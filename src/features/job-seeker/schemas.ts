import { z } from 'zod';

export const personalInfoSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  date_of_birth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  nationality: z.string().optional(),
  bio: z.string().max(500, 'Bio must be 500 characters or less').optional(),
});

export const contactInfoSchema = z.object({
  phone: z.string().optional(),
  alt_phone: z.string().optional(),
  preferred_contact: z.enum(['email', 'phone', 'alt_phone']),
});

export const addressSchema = z.object({
  country: z.string().min(1, 'Country is required'),
  province: z.string().optional(),
  district: z.string().optional(),
  sector: z.string().optional(),
  address: z.string().optional(),
});

export const professionalInfoSchema = z.object({
  professional_title: z.string().min(1, 'Professional title is required'),
  years_of_experience: z.number().min(0, 'Must be 0 or more').max(50, 'Must be 50 or less').optional(),
  employment_status: z.enum(['employed', 'unemployed', 'freelance', 'student']).optional(),
  preferred_job_type: z.enum(['full_time', 'part_time', 'contract', 'temporary', 'internship']).optional(),
  preferred_work_mode: z.enum(['remote', 'hybrid', 'onsite']).optional(),
  salary_expectation_min: z.number().min(0).optional(),
  salary_expectation_max: z.number().min(0).optional(),
});

export const educationSchema = z.object({
  institution: z.string().min(1, 'Institution is required'),
  degree: z.string().min(1, 'Degree is required'),
  field_of_study: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  is_current: z.boolean().default(false),
  description: z.string().optional(),
});

export const workExperienceSchema = z.object({
  company: z.string().min(1, 'Company is required'),
  position: z.string().min(1, 'Position is required'),
  employment_type: z.enum(['full_time', 'part_time', 'contract', 'internship']).optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  is_current: z.boolean().default(false),
  responsibilities: z.string().optional(),
  achievements: z.string().optional(),
});

export const skillSchema = z.object({
  name: z.string().min(1, 'Skill name is required'),
  level: z.enum(['beginner', 'intermediate', 'advanced', 'expert']),
  is_primary: z.boolean().default(false),
});

export const certificateSchema = z.object({
  title: z.string().min(1, 'Certificate title is required'),
  issuing_organization: z.string().min(1, 'Issuing organization is required'),
  issue_date: z.string().optional(),
  expiration_date: z.string().optional(),
  credential_id: z.string().optional(),
});

export const portfolioSchema = z.object({
  portfolio_website: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  github_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  linkedin_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  behance_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  dribbble_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  personal_website: z.string().url('Must be a valid URL').optional().or(z.literal('')),
});

export const jobApplicationSchema = z.object({
  cover_letter: z.string().max(5000, 'Cover letter is too long').optional(),
  resume_url: z.string().optional(),
});

export const jobPreferencesSchema = z.object({
  preferred_industries: z.array(z.string()).min(1, 'Select at least one industry'),
  preferred_categories: z.array(z.string()).min(1, 'Select at least one category'),
  preferred_job_types: z.array(z.string()).min(1, 'Select at least one job type'),
  preferred_work_arrangements: z.array(z.string()).min(1, 'Select at least one work arrangement'),
  preferred_locations: z.array(z.string()).default([]),
  salary_min: z.number().min(0).optional(),
  salary_max: z.number().min(0).optional(),
  salary_currency: z.string().default('USD'),
  availability: z.enum(['immediate', '2_weeks', '1_month', 'negotiable']),
  willing_to_relocate: z.boolean().default(false),
});

export const referenceSchema = z.object({
  full_name: z.string().min(1, 'Name is required'),
  company: z.string().optional(),
  position: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  relationship: z.string().optional(),
});

export const professionalSummarySchema = z.object({
  professional_title: z.string().min(2, 'Headline is required').max(100, 'Too long'),
  professional_summary: z.string().min(50, 'Summary must be at least 50 characters').max(2000, 'Too long'),
  years_of_experience: z.number().min(0).max(50).optional(),
  employment_status: z.enum(['employed', 'unemployed', 'freelance', 'student']).optional(),
});

export type JobPreferencesValues = z.infer<typeof jobPreferencesSchema>;
export type ReferenceValues = z.infer<typeof referenceSchema>;
export type ProfessionalSummaryValues = z.infer<typeof professionalSummarySchema>;

export type PersonalInfoValues = z.infer<typeof personalInfoSchema>;
export type ContactInfoValues = z.infer<typeof contactInfoSchema>;
export type AddressValues = z.infer<typeof addressSchema>;
export type ProfessionalInfoValues = z.infer<typeof professionalInfoSchema>;
export type EducationValues = z.infer<typeof educationSchema>;
export type WorkExperienceValues = z.infer<typeof workExperienceSchema>;
export type SkillValues = z.infer<typeof skillSchema>;
export type CertificateValues = z.infer<typeof certificateSchema>;
export type PortfolioValues = z.infer<typeof portfolioSchema>;
export type JobApplicationValues = z.infer<typeof jobApplicationSchema>;
