namespace habitSync;

using {managed} from '@sap/cds/common';

entity User : managed {
    key ID    : UUID;
        name  : String;
        email : String @assert.unique;

}
entity Habit : managed {
    key ID : UUID;
    name        : String;
    description : String(1000);
    archived    : Boolean default false;

    owner : Association to User;
}
entity HabitMember {
    key ID : UUID;

    habit : Association to Habit;
    user  : Association to User;

    joinedAt : Timestamp;
}
entity Invitation {
    key ID : UUID;

    habit  : Association to Habit;
    token  : String;
    status : String;

    createdAt : Timestamp;
}

entity Completion {
    key ID : UUID;

    habit : Association to Habit;
    user  : Association to User;
    date  : Date;
}
