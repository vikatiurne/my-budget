import { Response } from "express";

const clients = new Map<string, Set<Response>>();

interface GuestConnection {
  response: Response;
  token: string;
}

const guestClients = new Map<string, Set<GuestConnection>>();

export interface TravelExpenseAddedEvent {
  expenseId: string;
  title: string;
  amount: number;
  currency: string;
  guestName: string;
  timestamp: string;
}

const writeEvent = (response: Response, event: string, data: unknown): void => {
  if (response.writableEnded) return;
  response.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};

export const subscribeTravelEvents = (
  travelId: string,
  response: Response
): (() => void) => {
  const current = clients.get(travelId) ?? new Set<Response>();
  current.add(response);
  clients.set(travelId, current);

  return () => {
    const connections = clients.get(travelId);
    if (!connections) return;
    connections.delete(response);
    if (connections.size === 0) clients.delete(travelId);
  };
};

export const subscribeGuestTravelEvents = (
  travelId: string,
  token: string,
  response: Response
): (() => void) => {
  const connection: GuestConnection = { response, token };
  const current = guestClients.get(travelId) ?? new Set<GuestConnection>();
  current.add(connection);
  guestClients.set(travelId, current);

  return () => {
    const connections = guestClients.get(travelId);
    if (!connections) return;
    connections.delete(connection);
    if (connections.size === 0) guestClients.delete(travelId);
  };
};

export const notifyOwner = (
  travelId: string,
  event: string,
  data: unknown
): void => {
  const connections = clients.get(travelId);
  if (!connections) return;

  for (const response of connections) {
    writeEvent(response, event, data);
  }
};

export const notifyGuests = (
  travelId: string,
  event: string,
  data: unknown,
  token?: string
): void => {
  const connections = guestClients.get(travelId);
  if (!connections) return;

  for (const connection of connections) {
    if (token && connection.token !== token) continue;
    writeEvent(connection.response, event, data);
  }
};
