namespace habitSync;

using {managed} from '@sap/cds/common';

type InvitationStatus : String enum {
    PENDING;
    ACCEPTED;
    EXPIRED;
    REVOKED;
}

entity User : managed {
    key ID    : UUID;
        name  : String(100)  @mandatory;
        email : String(254)  @mandatory @assert.unique;
        // Never exposed by CatalogService (see srv/catalog-service.cds)
        passwordHash : String(128);
        passwordSalt : String(32);
}

entity Habit : managed {
    key ID          : UUID;
        name        : String(200)  @mandatory;
        description : String(1000);
        archived    : Boolean default false;
        targetDays  : Integer default 21 @assert.range: [21, 365];
        startDate   : Date;

        owner       : Association to User;
        members     : Composition of many HabitMember on members.habit = $self;
        invitations : Composition of many Invitation  on invitations.habit = $self;
}

@assert.unique: {
    memberPerHabit: [habit, user]
}
entity HabitMember {
    key ID : UUID;

    habit    : Association to Habit;
    user     : Association to User;
    joinedAt : Timestamp;
}

@assert.unique: {
    tokenUnique: [token]
}
entity Invitation {
    key ID : UUID;

    habit     : Association to Habit;
    token     : String(36);
    status    : InvitationStatus default 'PENDING';
    createdAt : Timestamp;
}

@assert.unique: {
    onePerDay: [habit, user, date]
}
entity Completion {
    key ID : UUID;

    habit : Association to Habit;
    user  : Association to User;
    date  : Date;
}
