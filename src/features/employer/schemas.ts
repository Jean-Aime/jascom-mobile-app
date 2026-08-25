import { z } from 'zod';

// ── Per-step schemas for the company registration wizard ──

export const companyBasicsSchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  industry: z.string().optional(),
  employee_count: z.number().min(0).optional(),
  founded_year: z.number().min(1800).max(new Date().getFullYear()).optional(),
  description: z.string().max(2000, 'Description is too long').optional(),
});

export const companyMissionSchema = z.object({
  mission: z.string().max(500, 'Mission is too long').optional(),
  vision: z.string().max(500, 'Vision is too long').optional(),
});

export const companyContactSchema = z.object({
  email: z.string().email('Must be a valid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  website: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  country: z.string().optional(),
  province: z.string().optional(),
  district: z.string().optional(),
  sector: z.string().optional(),
  address: z.string().optional(),
});

export const companyBrandingSchema = z.object({
  logo_url: z.string().optional(),
  cover_photo_url: z.string().optional(),
});

export const companySocialSchema = z.object({
  linkedin_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  twitter_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  facebook_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  instagram_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
});

export const companyProfileSchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  industry: z.string().optional(),
  employee_count: z.number().min(0).optional(),
  founded_year: z.number().min(1800).max(new Date().getFullYear()).optional(),
  description: z.string().max(2000, 'Description is too long').optional(),
  mission: z.string().max(500, 'Mission is too long').optional(),
  vision: z.string().max(500, 'Vision is too long').optional(),
  website: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  email: z.string().email('Must be a valid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  country: z.string().optional(),
  province: z.string().optional(),
  district: z.string().optional(),
  sector: z.string().optional(),
  address: z.string().optional(),
  twitter_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  linkedin_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  facebook_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  instagram_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
});

export const jobPostSchema = z.object({
  title: z.string().min(1, 'Job title is required'),
  description: z.string().min(1, 'Job description is required'),
  job_type: z.enum(['full_time', 'part_time', 'contract', 'temporary', 'internship']),
  department: z.string().optional(),
  experience_level: z.enum(['entry', 'mid', 'senior', 'lead', 'executive']).optional(),
  work_mode: z.enum(['remote', 'hybrid', 'onsite']).default('onsite'),
  salary_min: z.number().min(0).optional(),
  salary_max: z.number().min(0).optional(),
  num_positions: z.number().min(1, 'Must have at least 1 position').default(1),
  skills: z.array(z.string()).optional(),
  requirements: z.array(z.string()).optional(),
  responsibilities: z.array(z.string()).optional(),
  qualifications: z.array(z.string()).optional(),
  benefits: z.array(z.string()).optional(),
  required_documents: z.array(z.string()).optional(),
  location: z.string().optional(),
  deadline: z.string().optional(),
  status: z.enum(['draft', 'open', 'closed', 'filled', 'archived']).optional(),
});

export const interviewSchema = z.object({
  scheduled_date: z.string().min(1, 'Date is required'),
  scheduled_time: z.string().min(1, 'Time is required'),
  interview_type: z.enum(['video', 'phone', 'in_person']),
  meeting_link: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  notes: z.string().max(1000, 'Notes are too long').optional(),
});

export type CompanyProfileValues = z.infer<typeof companyProfileSchema>;
export type CompanyBasicsValues = z.infer<typeof companyBasicsSchema>;
export type CompanyMissionValues = z.infer<typeof companyMissionSchema>;
export type CompanyContactValues = z.infer<typeof companyContactSchema>;
export type CompanyBrandingValues = z.infer<typeof companyBrandingSchema>;
export type CompanySocialValues = z.infer<typeof companySocialSchema>;
export type JobPostValues = z.infer<typeof jobPostSchema>;
export type InterviewValues = z.infer<typeof interviewSchema>;
