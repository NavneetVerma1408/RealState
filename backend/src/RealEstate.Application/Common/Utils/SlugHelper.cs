using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace RealEstate.Application.Common.Utils;

public static partial class SlugHelper
{
    public const int MaxLength = 120;

    /// <summary>Turns any text into a URL slug, e.g. "Navi Mumbai (West)" → "navi-mumbai-west".</summary>
    public static string Generate(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return string.Empty;

        // Strip accents (é → e) so slugs stay ASCII.
        var normalized = text.Trim().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(normalized.Length);
        foreach (var ch in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
                sb.Append(ch);
        }

        var slug = NonAlphanumeric().Replace(sb.ToString().ToLowerInvariant(), "-").Trim('-');
        if (slug.Length > MaxLength) slug = slug[..MaxLength].TrimEnd('-');
        return slug;
    }

    /// <summary>Uses the explicit slug when given, otherwise derives one from the name.</summary>
    public static string FromInput(string? slug, string name)
    {
        var result = Generate(string.IsNullOrWhiteSpace(slug) ? name : slug);
        if (result.Length == 0)
            throw new ArgumentException("Could not build a URL slug: use letters or numbers in the name or slug.");
        return result;
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonAlphanumeric();
}
