using System.Text.RegularExpressions;
using NewsFlow.Core.Common;
using NewsFlow.Core.Entities;
using NewsFlow.Core.Enums;
using NewsFlow.Core.Interfaces;

namespace NewsFlow.Infrastructure.Pipeline;

/// <param name="SourceUrl">The feed/source URL the story came from.</param>
/// <param name="ArticleUrl">The story's own page (RSS item link). Stored on the article and used for de-duplication.</param>
public record IngestContext(
    string RawTitle,
    string RawContent,
    string SourceName,
    string SourceUrl,
    Guid UserId,
    string? ThumbnailUrl = null,
    string? VideoUrl = null,
    string? ArticleUrl = null)
{
    /// <summary>The link saved on the article: the story page when known, otherwise the source URL.</summary>
    public string LinkUrl => string.IsNullOrWhiteSpace(ArticleUrl) ? SourceUrl : ArticleUrl!;

    public Article? Article { get; set; }
    public bool ShouldStop { get; set; }
    public string? StopReason { get; set; }
    public FilterResult? FilterResult { get; set; }
}

public abstract class IngestHandler
{
    private IngestHandler? _next;

    public IngestHandler SetNext(IngestHandler next)
    {
        _next = next;
        return next;
    }

    public async Task HandleAsync(IngestContext context, CancellationToken ct = default)
    {
        if (context.ShouldStop) return;
        await ProcessAsync(context, ct);
        if (!context.ShouldStop && _next is not null)
            await _next.HandleAsync(context, ct);
    }

    protected abstract Task ProcessAsync(IngestContext context, CancellationToken ct);
}

public class DuplicateCheckHandler : IngestHandler
{
    private readonly IUnitOfWork _uow;

    public DuplicateCheckHandler(IUnitOfWork uow) => _uow = uow;

    protected override async Task ProcessAsync(IngestContext context, CancellationToken ct)
    {
        // The AI step rewrites headlines before saving, so a title match alone misses repeats
        // of the same story. The article URL is stable across fetches.
        var duplicate =
            (!string.IsNullOrWhiteSpace(context.ArticleUrl) &&
             await _uow.Articles.ExistsBySourceUrlAsync(context.ArticleUrl!, context.UserId, ct)) ||
            await _uow.Articles.ExistsByTitleAsync(context.RawTitle, context.UserId, ct);

        if (duplicate)
        {
            context.ShouldStop = true;
            context.StopReason = "Duplicate article detected.";
        }
    }
}

public class SourceValidationHandler : IngestHandler
{
    private readonly IUnitOfWork _uow;

    public SourceValidationHandler(IUnitOfWork uow) => _uow = uow;

    protected override async Task ProcessAsync(IngestContext context, CancellationToken ct)
    {
        var sources = await _uow.Sources.GetActiveByUserIdAsync(context.UserId, ct);
        var sourceExists = sources.Any(s =>
            s.Name.Equals(context.SourceName, StringComparison.OrdinalIgnoreCase));

        if (!sourceExists)
        {
            context.ShouldStop = true;
            context.StopReason = $"Source '{context.SourceName}' is not whitelisted.";
        }
    }
}

public class CategoryHandler : IngestHandler
{
    private static readonly (string[] Keywords, ArticleCategory Category)[] KeywordMap =
    [
        (["war", "military", "troops", "combat", "ceasefire", "airstrike"], ArticleCategory.ConflictAndWar),
        (["terrorist", "extremist", "attack", "bomb", "bombing", "jihad"], ArticleCategory.Terrorism),
        (["election", "parliament", "senate", "president", "government", "policy"], ArticleCategory.Politics),
        (["stock", "nasdaq", "market", "economy", "inflation", "gdp", "trade"], ArticleCategory.Finance),
        (["ai", "tech", "technology", "software", "apple", "google", "microsoft", "startup"], ArticleCategory.Technology),
        (["goal", "match", "tournament", "league", "championship", "player"], ArticleCategory.Sports),
        (["health", "vaccine", "hospital", "disease", "cancer", "mental health"], ArticleCategory.Health),
        (["movie", "music", "celebrity", "oscar", "grammy", "film", "actor"], ArticleCategory.Entertainment),
    ];

    // Whole-word matches (with an optional plural "s"). Plain substring matching put
    // "said"/"again" under Technology ("ai") and "award"/"toward" under Conflict ("war").
    private static readonly (Regex Pattern, ArticleCategory Category)[] Patterns =
        KeywordMap.Select(m => (
            new Regex(@"\b(?:" + string.Join("|", m.Keywords.Select(Regex.Escape)) + @")s?\b",
                      RegexOptions.IgnoreCase | RegexOptions.CultureInvariant | RegexOptions.Compiled),
            m.Category)).ToArray();

    /// <summary>Picks the first category whose keywords appear as whole words; General otherwise.</summary>
    public static ArticleCategory Categorize(string title, string content)
    {
        var text = $"{title} {content}";
        foreach (var (pattern, category) in Patterns)
            if (pattern.IsMatch(text)) return category;
        return ArticleCategory.General;
    }

    protected override Task ProcessAsync(IngestContext context, CancellationToken ct)
    {
        var articleResult = Article.Create(
            context.UserId,
            context.RawTitle,
            context.RawContent,
            Categorize(context.RawTitle, context.RawContent),
            ArticleTemplate.BreakingNews);

        if (articleResult.IsSuccess)
        {
            context.Article = articleResult.Value;
            context.Article.SetSource(context.SourceName, context.LinkUrl);
            context.Article.SetMedia(context.ThumbnailUrl, context.VideoUrl);
        }

        return Task.CompletedTask;
    }
}

public class SafetyFilterHandler : IngestHandler
{
    private readonly IContentFilterContext _filterContext;

    public SafetyFilterHandler(IContentFilterContext filterContext) =>
        _filterContext = filterContext;

    protected override async Task ProcessAsync(IngestContext context, CancellationToken ct)
    {
        if (context.Article is null) return;

        var result = await _filterContext.ExecuteAsync(context.Article, context.UserId, ct);
        context.FilterResult = result;

        if (result.Decision == ContentDecision.Block)
        {
            context.ShouldStop = true;
            context.StopReason = $"Blocked: {result.Reason}";
        }
    }
}

public class FlagCreationHandler : IngestHandler
{
    private readonly IUnitOfWork _uow;

    public FlagCreationHandler(IUnitOfWork uow) => _uow = uow;

    protected override async Task ProcessAsync(IngestContext context, CancellationToken ct)
    {
        if (context.Article is null) return;
        if (context.FilterResult?.Decision != ContentDecision.FlagForReview) return;

        var result = FlaggedPost.Create(
            context.Article.Id,
            context.FilterResult.Reason,
            Math.Max(1, context.FilterResult.SeverityScore),
            context.Article.Category,
            context.FilterResult.TriggerKeywords,
            context.SourceName);

        if (result.IsSuccess)
            await _uow.FlaggedPosts.AddAsync(result.Value, ct);
    }
}

public class AIRewriteHandler : IngestHandler
{
    private readonly IAIProvider _ai;

    public AIRewriteHandler(IAIProvider ai) => _ai = ai;

    protected override async Task ProcessAsync(IngestContext context, CancellationToken ct)
    {
        if (context.Article is null) return;

        try
        {
            var rewritten = await _ai.RewriteHeadlineAsync(context.Article.Title, ct);
            context.Article.Update(rewritten, context.Article.ContentMd, context.Article.Category);
        }
        catch
        {
            // AI rewrite is best-effort — keep original headline and continue to persistence
        }
    }
}

public class PersistenceHandler : IngestHandler
{
    private readonly IUnitOfWork _uow;

    public PersistenceHandler(IUnitOfWork uow) => _uow = uow;

    protected override async Task ProcessAsync(IngestContext context, CancellationToken ct)
    {
        if (context.Article is null) return;
        await _uow.Articles.AddAsync(context.Article, ct);
        await _uow.CommitAsync(ct);
    }
}

public class IngestPipelineFactory
{
    private readonly IUnitOfWork _uow;
    private readonly IContentFilterContext _filterContext;
    private readonly IAIProvider _ai;

    public IngestPipelineFactory(
        IUnitOfWork uow,
        IContentFilterContext filterContext,
        IAIProvider ai)
    {
        _uow = uow;
        _filterContext = filterContext;
        _ai = ai;
    }

    public IngestHandler Build()
    {
        var duplicate = new DuplicateCheckHandler(_uow);
        var source    = new SourceValidationHandler(_uow);
        var category  = new CategoryHandler();
        var safety    = new SafetyFilterHandler(_filterContext);
        var flag      = new FlagCreationHandler(_uow);
        var rewrite   = new AIRewriteHandler(_ai);
        var persist   = new PersistenceHandler(_uow);

        duplicate
            .SetNext(source)
            .SetNext(category)
            .SetNext(safety)
            .SetNext(flag)
            .SetNext(rewrite)
            .SetNext(persist);

        return duplicate;
    }
}
