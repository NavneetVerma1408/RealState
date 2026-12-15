namespace RealEstate.Domain.Enums;

public enum PropertyStatus
{
    Available = 1,
    Sold = 2,
    UnderConstruction = 3
}

public enum FurnishingStatus
{
    Unfurnished = 1,
    SemiFurnished = 2,
    FullyFurnished = 3
}

public enum FacingDirection
{
    North = 1,
    South = 2,
    East = 3,
    West = 4,
    NorthEast = 5,
    NorthWest = 6,
    SouthEast = 7,
    SouthWest = 8
}

public enum OwnershipType
{
    Freehold = 1,
    Leasehold = 2,
    CooperativeSociety = 3,
    PowerOfAttorney = 4
}

public enum AreaUnit
{
    SqFt = 1,
    SqMeter = 2,
    SqYard = 3,
    Acre = 4
}

public enum PropertyImageType
{
    Gallery = 1,
    FloorPlan = 2
}

public enum EnquiryType
{
    General = 1,
    SiteVisit = 2,
    CallBack = 3,
    WhatsApp = 4
}

public enum EnquiryStatus
{
    New = 1,
    Contacted = 2,
    SiteVisitScheduled = 3,
    SiteVisitDone = 4,
    Converted = 5,
    Closed = 6
}
