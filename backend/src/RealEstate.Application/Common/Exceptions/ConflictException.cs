namespace RealEstate.Application.Common.Exceptions;

/// <summary>
/// Thrown when a request clashes with existing data (duplicate slug/name, or a record that is
/// still in use and cannot be deleted). Mapped to HTTP 409 by the API's exception handler.
/// </summary>
public class ConflictException(string message) : Exception(message);
