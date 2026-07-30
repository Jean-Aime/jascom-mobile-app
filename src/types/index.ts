/**
 * Core domain types for JACOM CONNECT.
 * Field names mirror the database schema (snake_case) so types map
 * directly to Supabase query results without manual transformation.
 */

export type UserRole = 'job_seeker' | 'employer' | 'customer' | 'professional' | 'admin';
export type AdminRole = 'super_admin' | 'admin' | 'moderator' | 'support_agent';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type AvailabilityStatus = 'available' | 'busy' | 'unavailable';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  bio: string | null;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  verification_status: VerificationStatus;
  availability: AvailabilityStatus;
  rating: number;
  review_count: number;
  completed_jobs: number;
  created_at: string;
  updated_at: string;
  cover_photo_url: string | null;
  first_name: string | null;
  last_name: string | null;
  date_of_birth: string | null;
  gender: string | null;
  nationality: string | null;
  country: string | null;
  province: string | null;
  district: string | null;
  sector: string | null;
  address: string | null;
  alt_phone: string | null;
  preferred_contact: string | null;
  professional_title: string | null;
  years_of_experience: number | null;
  employment_status: string | null;
  preferred_job_type: string | null;
  preferred_work_mode: string | null;
  salary_expectation_min: number | null;
  salary_expectation_max: number | null;
  salary_currency: string | null;
  cv_url: string | null;
  profile_completion: number;
  profile_strength: number;
  email_verified: boolean;
  phone_verified: boolean;
  verification_level: number;
  professional_summary: string | null;
  availability_for_work: string | null;
  willing_to_relocate: boolean;
  preferred_industries: string[];
  preferred_job_categories: string[];
  preferred_locations: string[];
  portfolio_website: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  behance_url: string | null;
  dribbble_url: string | null;
  personal_website: string | null;
  hourly_rate: number | null;
  min_booking_fee: number | null;
  service_radius: number | null;
  emergency_available: boolean;
  business_address: string | null;
  response_time: string | null;
  languages: string[];
  working_hours: Record<string, { start: string; end: string } | null> | null;
  portfolio_images: string[];
  portfolio_videos: string[];
  admin_role: AdminRole | null;
  is_suspended: boolean;
  suspended_reason: string | null;
  suspended_at: string | null;
  suspended_by: string | null;
  expo_push_token: string | null;
}

export interface Company {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  industry: string | null;
  website: string | null;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  verification_status: VerificationStatus;
  employee_count: number | null;
  created_at: string;
  updated_at: string;
  cover_photo_url: string | null;
  founded_year: number | null;
  mission: string | null;
  vision: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  province: string | null;
  district: string | null;
  sector: string | null;
  address: string | null;
  twitter_url: string | null;
  linkedin_url: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  profile_completion: number;
  rating: number;
  review_count: number;
}

export type JobType = 'full_time' | 'part_time' | 'contract' | 'temporary' | 'internship';
export type JobStatus = 'draft' | 'open' | 'closed' | 'filled' | 'archived';
export type WorkMode = 'remote' | 'hybrid' | 'onsite';

export interface Job {
  id: string;
  company_id: string;
  title: string;
  description: string;
  requirements: string[];
  skills: string[];
  job_type: JobType;
  salary_min: number | null;
  salary_max: number | null;
  currency: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  is_remote: boolean;
  work_mode: WorkMode | null;
  status: JobStatus;
  view_count: number;
  application_count: number;
  created_at: string;
  updated_at: string;
  deadline: string | null;
  benefits: string[];
  department: string | null;
  experience_level: string | null;
  num_positions: number;
  required_documents: string[];
  qualifications: string[];
  responsibilities: string[];
}

export type ApplicationStatus =
  | 'submitted'
  | 'reviewed'
  | 'shortlisted'
  | 'interview'
  | 'offered'
  | 'rejected'
  | 'withdrawn';

export interface JobApplication {
  id: string;
  job_id: string;
  applicant_id: string;
  cover_letter: string | null;
  resume_url: string | null;
  status: ApplicationStatus;
  match_score: number | null;
  created_at: string;
  updated_at: string;
}

export type ServiceCategory =
  | 'plumbing'
  | 'electrical'
  | 'cleaning'
  | 'tutoring'
  | 'mechanic'
  | 'legal'
  | 'tech'
  | 'construction'
  | 'beauty'
  | 'other';

export type PriceUnit = 'hour' | 'day' | 'fixed' | 'project';

export interface Service {
  id: string;
  provider_id: string;
  title: string;
  description: string;
  category: ServiceCategory;
  price: number;
  currency: string;
  price_unit: PriceUnit;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  is_available: boolean;
  rating: number;
  review_count: number;
  booking_count: number;
  created_at: string;
  updated_at: string;
  estimated_duration: string | null;
  service_area: string | null;
  gallery: string[];
  included_items: string[];
  excluded_items: string[];
  requirements: string[];
}

export type BookingStatus =
  | 'pending'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'declined';

export interface Booking {
  id: string;
  service_id: string;
  customer_id: string;
  provider_id: string;
  scheduled_at: string | null;
  location: string | null;
  notes: string | null;
  status: BookingStatus;
  total_price: number | null;
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  participant_a_id: string;
  participant_b_id: string;
  last_message_id: string | null;
  last_message_at: string | null;
  unread_count_a: number;
  unread_count_b: number;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  attachment_url: string | null;
  is_read: boolean;
  created_at: string;
}

export type ReviewTargetType = 'job' | 'service' | 'company' | 'user';

export interface Review {
  id: string;
  author_id: string;
  target_type: ReviewTargetType;
  target_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  category: string;
  priority: string;
  is_read: boolean;
  created_at: string;
}

export interface Bookmark {
  id: string;
  user_id: string;
  target_type: ReviewTargetType;
  target_id: string;
  created_at: string;
}

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type VerificationLevel = 0 | 1 | 2 | 3 | 4;

export type AvailabilityForWork = 'immediate' | '2_weeks' | '1_month' | 'negotiable';

export type WorkArrangement = 'remote' | 'hybrid' | 'onsite';

export interface JobPreferences {
  id: string;
  user_id: string;
  preferred_industries: string[];
  preferred_categories: string[];
  preferred_job_types: string[];
  preferred_work_arrangements: string[];
  preferred_locations: string[];
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  availability: AvailabilityForWork;
  willing_to_relocate: boolean;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface JobSeekerReference {
  id: string;
  user_id: string;
  full_name: string;
  company: string | null;
  position: string | null;
  phone: string | null;
  email: string | null;
  relationship: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileStrengthResult {
  score: number;
  level: VerificationLevel;
  missing: ProfileRequirement[];
  canApply: boolean;
}

export interface ProfileRequirement {
  key: string;
  label: string;
  completed: boolean;
  route: string;
}

export interface UserSkill {
  id: string;
  user_id: string;
  name: string;
  level: SkillLevel;
  is_primary: boolean;
  created_at: string;
}

export interface Education {
  id: string;
  user_id: string;
  institution: string;
  degree: string;
  field_of_study: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkExperience {
  id: string;
  user_id: string;
  company: string;
  position: string;
  employment_type: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  responsibilities: string | null;
  achievements: string | null;
  created_at: string;
  updated_at: string;
}

export interface Certificate {
  id: string;
  user_id: string;
  title: string;
  issuing_organization: string;
  issue_date: string | null;
  expiration_date: string | null;
  credential_id: string | null;
  file_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobView {
  id: string;
  user_id: string;
  job_id: string;
  viewed_at: string;
}

export interface JobWithCompany extends Job {
  company: Company | null;
}

export interface JobApplicationWithJob extends JobApplication {
  job: JobWithCompany | null;
}

export type InterviewType = 'video' | 'phone' | 'in_person';
export type InterviewStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';

export interface Interview {
  id: string;
  application_id: string;
  employer_id: string;
  candidate_id: string;
  scheduled_date: string;
  scheduled_time: string;
  interview_type: InterviewType;
  meeting_link: string | null;
  notes: string | null;
  status: InterviewStatus;
  created_at: string;
  updated_at: string;
}

export type VerificationDocType = 'business_registration' | 'tax_certificate' | 'company_license' | 'other';

export interface CompanyVerificationDoc {
  id: string;
  company_id: string;
  doc_type: VerificationDocType;
  file_url: string;
  created_at: string;
}

export interface CandidateBookmark {
  id: string;
  employer_id: string;
  candidate_id: string;
  notes: string | null;
  created_at: string;
}

export interface JobApplicationWithApplicant extends JobApplication {
  applicant: Profile | null;
  job: JobWithCompany | null;
}

export interface EmployerDashboardStats {
  activeJobs: number;
  draftJobs: number;
  closedJobs: number;
  totalApplicants: number;
  interviewsScheduled: number;
  hiresMade: number;
  verificationStatus: VerificationStatus;
  profileCompletion: number;
  totalViews: number;
  hiringRate: number;
}

export interface ServiceWithProvider extends Service {
  provider: Profile | null;
}

export interface BookingWithRelations extends Booking {
  service: Service | null;
  provider: Profile | null;
  customer: Profile | null;
}

export interface ReviewWithAuthor extends Review {
  author: Profile | null;
}

export interface AvailabilitySlot {
  id: string;
  professional_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
  created_at: string;
}

export interface ProfessionalDashboardStats {
  activeBookings: number;
  todaysSchedule: number;
  activeServices: number;
  rating: number;
  reviewCount: number;
  profileCompletion: number;
  bookingRequests: number;
  completedJobs: number;
}

export interface CustomerDashboardStats {
  activeBookings: number;
  completedBookings: number;
  favoriteProviders: number;
  savedServices: number;
}

// ---- Phase 7: Smart Platform Types ----

export type ReportTargetType = 'job' | 'company' | 'service' | 'user' | 'message' | 'booking';
export type ReportReason = 'fake_job' | 'fake_company' | 'fake_professional' | 'abuse' | 'spam' | 'inappropriate' | 'other';
export type ReportStatus = 'pending' | 'reviewed' | 'actioned' | 'dismissed';

export interface UserReport {
  id: string;
  reporter_id: string;
  reported_id: string | null;
  target_type: ReportTargetType;
  target_id: string | null;
  reason: ReportReason;
  description: string | null;
  status: ReportStatus;
  created_at: string;
}

export interface UserBlock {
  id: string;
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

export interface UserPresence {
  id: string;
  user_id: string;
  is_online: boolean;
  last_seen: string;
}

export interface SavedLocation {
  id: string;
  user_id: string;
  label: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  radius: number | null;
  created_at: string;
}

export interface SearchHistoryEntry {
  id: string;
  user_id: string;
  query: string;
  search_type: string;
  filters: Record<string, unknown> | null;
  created_at: string;
}

export interface MatchScore {
  score: number;
  factors: {
    skills: number;
    experience: number;
    location: number;
    availability: number;
    jobType: number;
    salary: number;
  };
}

export interface ConversationWithDetails extends Conversation {
  other_participant: Profile | null;
  last_message: Message | null;
  other_presence: UserPresence | null;
}

export interface MessageWithSender extends Message {
  sender: Profile | null;
}

export interface NotificationWithCategory extends Notification {
  category: string | null;
  priority: string;
}

// ---- Phase 8: Admin Platform Types ----

export interface AuditLog {
  id: string;
  actor_id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface AdminSettings {
  id: string;
  key: string;
  value: Record<string, unknown>;
  updated_by: string | null;
  updated_at: string;
}

export interface CmsContent {
  id: string;
  slug: string;
  title: string;
  body: string;
  category: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  type: 'job' | 'service';
  icon: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface AdminNotification {
  id: string;
  admin_id: string;
  title: string;
  body: string;
  target_audience: 'all' | 'employers' | 'job_seekers' | 'customers' | 'professionals';
  sent_at: string | null;
  created_at: string;
}

export interface AdminDashboardStats {
  totalUsers: number;
  activeUsers: number;
  onlineUsers: number;
  jobSeekers: number;
  employers: number;
  customers: number;
  professionals: number;
  companies: number;
  jobs: number;
  services: number;
  bookings: number;
  applications: number;
  messages: number;
  reviews: number;
  reports: number;
  verificationsPending: number;
}

export interface UserWithStats extends Profile {
  job_count?: number;
  service_count?: number;
  booking_count?: number;
  application_count?: number;
}

export interface AuditLogWithActor extends AuditLog {
  actor: Profile | null;
}
