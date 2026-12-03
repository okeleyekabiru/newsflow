using FluentAssertions;
using NewsFlow.Core.Enums;
using NewsFlow.Infrastructure.Pipeline;
using Xunit;

namespace NewsFlow.Workers.Tests;

public class CategoryHandlerTests
{
    [Theory]
    // Substrings that used to mis-file articles under substring matching
    [InlineData("Minister said again the plan would proceed", ArticleCategory.General)]   // "ai" inside said/again
    [InlineData("Film director wins top award", ArticleCategory.Entertainment)]           // "war" inside award
    [InlineData("Storm warning issued for coast", ArticleCategory.General)]               // "war" inside warning
    // Whole-word matches still work, including plurals
    [InlineData("Troops cross border as war escalates", ArticleCategory.ConflictAndWar)]
    [InlineData("New AI model released by startup", ArticleCategory.Technology)]
    [InlineData("Technology shares rally", ArticleCategory.Technology)]
    [InlineData("Stocks slide as inflation rises", ArticleCategory.Finance)]
    [InlineData("Elections called after parliament vote", ArticleCategory.Politics)]
    public void Categorize_MatchesWholeWordsOnly(string title, ArticleCategory expected)
    {
        CategoryHandler.Categorize(title, "").Should().Be(expected);
    }
}
