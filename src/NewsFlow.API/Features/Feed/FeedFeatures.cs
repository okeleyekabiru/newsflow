using MediatR;
using NewsFlow.Core.Common;
using NewsFlow.Core.Enums;
using NewsFlow.Core.Interfaces;

namespace NewsFlow.API.Features.Feed;

// ── Query ─────────────────────────────────────────────────────────────────────

public record GetFeedQuery(
    Guid UserId,
    ArticleStatus? StatusFilter,
    ArticleCategory? CategoryFilter,
    int Page   = 1,
    int PerPage = 20) : IRequest<Result<FeedPageDto>>;

// ── DTOs ─────────────────────────────────────────────────────────────────────

public record FeedItemDto(
    Guid Id, string Title, string Status, string Category,
    string Template, int WordCount, string? SourceName, DateTime UpdatedAt,
    string? ThumbnailUrl, string? VideoUrl);

/// <param name="HiddenCount">Articles left out because their source is paused or removed.</param>
public record FeedPageDto(IEnumerable<FeedItemDto> Items, int Total, int Page, int PerPage, int HiddenCount);

// ── Handler ───────────────────────────────────────────────────────────────────

public class GetFeedHandler : IRequestHandler<GetFeedQuery, Result<FeedPageDto>>
{
    private readonly IUnitOfWork _uow;
    public GetFeedHandler(IUnitOfWork uow) => _uow = uow;

    public async Task<Result<FeedPageDto>> Handle(GetFeedQuery q, CancellationToken ct)
    {
        // Filtering and paging happen in the database, not in memory.
        var page = await _uow.Articles.GetFeedPageAsync(
            q.UserId, q.StatusFilter, q.CategoryFilter, q.Page, q.PerPage, ct);

        var items = page.Items.Select(a => new FeedItemDto(
            a.Id, a.Title, a.Status.ToString(), a.Category.ToString(),
            a.Template.ToString(), a.WordCount, a.SourceName, a.UpdatedAt,
            a.ThumbnailUrl, a.VideoUrl));

        return Result.Success(new FeedPageDto(items, page.Total, q.Page, q.PerPage, page.Hidden));
    }
}
