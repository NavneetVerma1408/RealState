namespace RealEstate.Application.Common.Utils;

public static class TextHelper
{
    /// <summary>Trims the value and turns empty / whitespace-only strings into null.</summary>
    public static string? NullIfBlank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    /// <summary>"1 property", "3 properties".</summary>
    public static string PropertyCount(int count) => count == 1 ? "1 property" : $"{count} properties";
}
