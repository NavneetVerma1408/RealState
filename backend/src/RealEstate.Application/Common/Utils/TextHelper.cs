namespace RealEstate.Application.Common.Utils;

public static class TextHelper
{
    /// <summary>Trims the value and turns empty / whitespace-only strings into null.</summary>
    public static string? NullIfBlank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    /// <summary>Phone number pattern accepted from forms: digits, spaces, dashes, brackets, optional leading +.</summary>
    public const string PhonePattern = @"^\+?[0-9\s\-()]{7,20}$";

    /// <summary>Keeps digits and a leading "+", so "98765 43210" and "98765-43210" are the same number.</summary>
    public static string NormalisePhone(string phone)
    {
        var trimmed = phone.Trim();
        var digits = new string(trimmed.Where(char.IsDigit).ToArray());
        return trimmed.StartsWith('+') ? "+" + digits : digits;
    }

    /// <summary>True when a normalised phone number has a plausible length (7 to 15 digits).</summary>
    public static bool IsValidPhone(string normalisedPhone) => normalisedPhone.TrimStart('+').Length is >= 7 and <= 15;

    /// <summary>"1 property", "3 properties".</summary>
    public static string PropertyCount(int count) => count == 1 ? "1 property" : $"{count} properties";
}
