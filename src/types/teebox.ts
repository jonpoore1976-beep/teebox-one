export type VictorianRegion =
  | 'Melbourne Sandbelt'
  | 'Metro Melbourne'
  | 'Mornington Peninsula'
  | 'Bellarine & Surf Coast'
  | 'Yarra Valley & Dandenongs'
  | 'Gippsland'
  | 'Central Victoria & Murray'
  | 'Western & Grampians';

export type AccessType = 'Private' | 'Semi-Private' | 'Public';

export interface Course {
  id: string;
  clubId: string;
  name: string;
  holes: 9 | 18 | 27;
  par: number;
  lengthMetres?: number;
}

export interface Club {
  id: string;
  name: string;
  region: VictorianRegion;
  suburb: string;
  postcode: string;
  accessType: AccessType;
  verified: boolean;
  tagline?: string;
  description?: string;
  website?: string;
  reciprocalClubIds?: string[];
  courses: Course[];
}

export type RoleMode = 'golfer' | 'coach' | 'club_manager';

export type PrivacyLevel =
  | 'Open to Connect'
  | 'Looking for a Game'
  | 'Club Members Only';

export type GolfLinkVisibility = 'private' | 'groups' | 'connections';

export interface ClubMembership {
  id: string;
  clubId: string;
  startYear: number;
  endYear?: number; // undefined = Present
  isHomeClub?: boolean;
  verified?: boolean;
}

export interface CoursePlayedLog {
  courseId: string;
  clubId: string;
  lastPlayedDate?: string;
  timesPlayed: number;
}

export interface CoachingRecord {
  id: string;
  programTitle: string;
  institutionOrAcademy: string;
  coachUserId?: string;
  coachName: string;
  period: string;
  focusArea?: string;
}

export interface Endorsement {
  id: string;
  label: string;
  fromUserId: string;
  courseId?: string;
  createdAt: string;
}

export interface PlayedWithRecord {
  partnerUserId: string;
  clubId: string;
  courseId: string;
  date: string;
  verifiedVia: 'qr' | 'round_checkin' | 'group';
}

export interface UserProfile {
  id: string;
  role: RoleMode;
  tierLabel: 'Free Core' | 'Coach Pro' | 'Club Hub SaaS';
  name: string;
  handle: string;
  avatarInitials: string;
  avatarBg: string;
  avatarImage?: string;
  headline: string;
  handicap: number | null; // GA Handicap
  golfLinkNumber?: string; // 10-digit GA GolfLink ID
  golfLinkVisibility: GolfLinkVisibility;
  homeClubId: string;
  managedClubId?: string; // for Club Manager role
  verifiedMember: boolean;
  verifiedCoach?: boolean;
  coachAcademy?: string;
  coachCredentials?: string[];
  instagramHandle?: string;
  privacyLevel: PrivacyLevel;
  playingPreferences: string[];
  clubHistory: ClubMembership[];
  coursesPlayed: CoursePlayedLog[];
  coachingHistory: CoachingRecord[];
  endorsements: Endorsement[];
  playedWith: PlayedWithRecord[];
  connections: string[]; // user IDs
  followingCoaches: string[]; // coach user IDs
  pinnedPostIds: string[];
}

export type FeedPostType = 'round_checkin' | 'instagram' | 'article' | 'milestone' | 'club_notice';

export type ResumeMediaCategory = 'Swing Clip' | 'Course Photo' | 'Round Highlight';

export interface FeedComment {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
}

export interface FeedPost {
  id: string;
  type: FeedPostType;
  authorId: string;
  createdAt: string;
  body: string;
  clubId?: string;
  courseId?: string;
  groupId?: string;
  taggedPartnerIds?: string[];
  playedTogetherVerified?: boolean;
  roundScore?: string;
  photoUrl?: string;
  photoTheme?: 'sandbelt' | 'links' | 'sunrise' | 'academy' | 'peninsula' | 'clubhouse';
  photoCaption?: string;
  instagram?: {
    url: string;
    handle: string;
    category: ResumeMediaCategory;
    isReel: boolean;
    thumbnailTheme: 'sandbelt' | 'links' | 'sunrise' | 'academy' | 'peninsula';
    duration?: string;
    likesHint?: string;
  };
  article?: {
    url: string;
    title: string;
    domain: string;
    excerpt: string;
    readTime?: string;
  };
  milestone?: {
    badge: string;
    title: string;
    metric?: string;
    subtitle?: string;
  };
  applauseUserIds: string[];
  endorseUserIds: string[];
  comments: FeedComment[];
}

export type RollCallStatus = 'IN' | 'OUT' | 'STANDBY';

export interface RollCallVote {
  userId: string;
  status: RollCallStatus;
  updatedAt: string;
}

export interface RollCall {
  id: string;
  title: string;
  clubId: string;
  courseId: string;
  date: string;
  teeTime: string;
  maxSpots: number;
  notes?: string;
  createdBy: string;
  votes: RollCallVote[];
}

export interface GroupMessage {
  id: string;
  senderId: string; // 'system' for automated roll-call promotion alerts
  text: string;
  createdAt: string;
  isSystem?: boolean;
}

export interface PlayingGroup {
  id: string;
  name: string;
  tagline: string;
  clubId?: string; // undefined = cross-course syndicate
  newcomerFriendly: boolean;
  adminIds: string[];
  memberIds: string[];
  rollCalls: RollCall[];
  messages: GroupMessage[];
}

export interface TeeTimeProposal {
  id: string;
  clubId: string;
  courseId: string;
  date: string;
  teeTime: string;
  openSpots: number;
  notes?: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface DirectMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
  proposal?: TeeTimeProposal;
}

export interface DirectThread {
  id: string;
  participantIds: [string, string];
  messages: DirectMessage[];
}

export interface PendingVerificationRequest {
  id: string;
  clubId: string;
  userId: string;
  gaNumber: string;
  requestedAt: string;
  note?: string;
  status: 'pending' | 'approved' | 'declined';
}

export interface ConnectionRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  note?: string;
  courseId?: string;
  createdAt: string;
  status: 'pending' | 'accepted' | 'ignored';
}

export interface ReciprocalTeeTimeRequest {
  id: string;
  requesterUserId: string;
  homeClubId: string;
  hostClubId: string;
  courseId: string;
  preferredDate: string;
  preferredTimeWindow: string;
  playersCount: number;
  notes?: string;
  status: 'pending' | 'approved' | 'declined';
  adminResponseNote?: string;
  createdAt: string;
  decidedAt?: string;
  decidedBy?: string;
}

export interface MissingClubRequest {
  id: string;
  clubName: string;
  suburb: string;
  state: string;
  courseNames: string;
  submittedBy: string;
  submittedAt: string;
}

export interface ClaimClubRequest {
  id: string;
  clubId: string;
  contactName: string;
  contactRole: string;
  email: string;
  submittedAt: string;
}

export type MainTab = 'clubhouse' | 'resume' | 'connect' | 'groups';

export interface TeeBoxState {
  activeRole: RoleMode;
  clubs: Club[];
  users: UserProfile[];
  posts: FeedPost[];
  groups: PlayingGroup[];
  directThreads: DirectThread[];
  pendingVerifications: PendingVerificationRequest[];
  connectionRequests: ConnectionRequest[];
  reciprocalRequests: ReciprocalTeeTimeRequest[];
  missingClubRequests: MissingClubRequest[];
  claimClubRequests: ClaimClubRequest[];
}
