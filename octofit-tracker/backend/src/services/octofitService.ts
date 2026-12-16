import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function validObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  const input = _input && typeof _input === 'object' ? _input as Record<string, unknown> : {};
  const { userId, teamId, type, minutes } = input;
  if (!validObjectId(userId) || !validObjectId(teamId) ||
      typeof type !== 'string' || type.trim() === '' ||
      typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError(400, 'Activity requires valid userId, teamId, type, and minutes');
  }
  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) throw httpError(404, 'User or team not found');

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  const input = _input && typeof _input === 'object' ? _input as Record<string, unknown> : {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) throw httpError(400, 'Team name is required');
  const mascot = typeof input.mascot === 'string' ? input.mascot.trim() : '';
  if (!mascot) throw httpError(400, 'Team mascot is required');

  const members = Array.isArray(input.members)
    ? input.members.filter(validObjectId)
    : [];
  if (Array.isArray(input.members) && input.members.some((id) => !validObjectId(id))) {
    throw httpError(400, 'Team members must contain valid user IDs');
  }
  const team = await Team.create({ name, mascot, members });
  return team.toObject();
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const activities = await Activity.find().lean();
  const totals = new Map<string, number>();
  for (const activity of activities) {
    const teamId = activity.team.toString();
    totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totals.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const decodedEmail = decodeURIComponent(userEmail);
  const user = await User.findOne({ email: decodedEmail }).lean();
  if (!user) throw httpError(404, 'User not found');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const targetFocus = user.fitnessGoal || recentActivity?.type;
  const workouts = await Workout.find().lean();
  const ranked = workouts
    .map((workout) => ({
      ...workout,
      reason: targetFocus && workout.focus === targetFocus
        ? `Matches your ${targetFocus} goal or recent activity`
        : 'A balanced workout based on your recent activity',
    }))
    .sort((a, b) => {
      const aMatch = a.focus === targetFocus ? 1 : 0;
      const bMatch = b.focus === targetFocus ? 1 : 0;
      return bMatch - aMatch;
    });
  return ranked;
}

export { User };
