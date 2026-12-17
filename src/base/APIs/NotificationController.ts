import { BaseURL } from '../config/BaseURL';

/** The user's notification inbox (every push / workflow message is kept here, app or not). */
export const NotificationController = {
  /** ?pageIndex&pageSize&unreadOnly : newest first; message = unread count */
  inbox: `${BaseURL}/Notification/inbox`,
  unreadCount: `${BaseURL}/Notification/unreadCount`,
  /** body { ids: number[] } or { all: true } */
  markRead: `${BaseURL}/Notification/markRead`,
};
