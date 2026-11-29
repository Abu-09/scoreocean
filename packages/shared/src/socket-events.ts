/**
 * All Socket.IO event names — single source of truth
 * Used by both server and web client
 */
export const SOCKET_EVENTS = {
  // Connection
  JOIN_AUCTION: 'auction:join',
  LEAVE_AUCTION: 'auction:leave',

  // Bidding
  PLACE_BID: 'bid:place',
  BID_UPDATE: 'bid:update',
  BID_ACCEPTED: 'bid:accepted',
  BID_REJECTED: 'bid:rejected',

  // Player flow
  PLAYER_NOMINATED: 'player:nominated',
  PLAYER_SOLD: 'player:sold',
  PLAYER_UNSOLD: 'player:unsold',
  NEXT_PLAYER: 'player:next',

  // Auction control
  AUCTION_STARTED: 'auction:started',
  AUCTION_PAUSED: 'auction:paused',
  AUCTION_RESUMED: 'auction:resumed',
  AUCTION_ENDED: 'auction:ended',
  SETTINGS_UPDATED: 'settings:updated',

  // Timer
  TIMER_TICK: 'timer:tick',
  TIMER_EXPIRED: 'timer:expired',
  TIMER_RESET: 'timer:reset',

  // Spectator
  STATE_SYNC: 'state:sync',         // full state push on join
  PURSE_UPDATE: 'purse:update',     // team purse changed

  // Errors
  AUCTION_ERROR: 'auction:error',
} as const;

export type SocketEvent = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];
