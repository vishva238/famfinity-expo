import { Timestamp } from 'firebase/firestore';

/** users/{uid} */
export interface UserProfile {
  id: string;
  name?: string;
  email?: string;
  photoUrl?: string | null;
  familyId?: string | null;
}

/** families/{id} */
export interface Family {
  id: string;
  name: string;
  createdAt?: Timestamp;
  createdBy?: string;
  members: string[];
  pendingMembers?: string[];
}

/** families/{id}/lists/{listId} */
export interface ListItem {
  addedBy?: string;
  addedAt?: Timestamp;
  completed: boolean;
}

export interface FamilyList {
  id: string;
  name: string;
  createdAt?: Timestamp;
  createdBy?: string;
  items: Record<string, ListItem>;
}

/** families/{id}/chat/{msgId} */
export interface ChatMessage {
  id: string;
  message: string;
  senderId: string;
  senderName: string;
  timestamp: Timestamp | null;
}

/** families/{id}/calendar/{eventId} */
export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: Timestamp;
  createdAt?: Timestamp;
  createdBy?: string;
}

/** families/{id}/documents/{docId} */
export interface FamilyDocument {
  id: string;
  name: string;
  url: string;
  uploadedBy?: string;
  uploadedAt?: Timestamp;
  contentType?: string;
}

/** families/{id}/latest_locations/{uid} */
export interface MemberLocation {
  userId: string;
  latitude: number;
  longitude: number;
  timestamp?: Timestamp;
}
