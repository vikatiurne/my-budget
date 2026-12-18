export interface Participant {
  id: string;
  name: string;
}

export function formatParticipantsInline(participants: Participant[] | undefined | null): string {
  if (!participants || participants.length === 0) return "";
  return participants.map((p) => p.name).join(", ");
}

export function participantDisplayName(
  participants: Participant[] | undefined | null,
  participantId: string | undefined | null
): string {
  if (!participantId) return "";
  const found = participants?.find((p) => p.id === participantId);
  if (found) return found.name;
  return "";
}
