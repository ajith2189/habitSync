using {habitSync} from '../db/schema';

@requires: 'authenticated-user'
service CatalogService {

    entity Users        as projection on habitSync.User excluding { passwordHash, passwordSalt };
    entity Habits       as projection on habitSync.Habit;
    entity HabitMembers as projection on habitSync.HabitMember;
    entity Invitations  as projection on habitSync.Invitation;
    entity Completions  as projection on habitSync.Completion;

    action acceptInvitation(token: String) returns String;

    action habitCompletion(habit_ID: UUID) returns String;

    action getHabitStats(habit_ID: UUID)   returns {
        completionPercentage : Decimal(5, 2);
        currentStreak        : Integer;
        longestStreak        : Integer;
        totalCompletions     : Integer;
    }
}
