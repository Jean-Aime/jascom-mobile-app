import { z } from 'zod';

export const serviceFormSchema = z.object({
  title: z.string().min(1, 'Service title is required'),
  description: z.string().min(1, 'Description is required'),
  category: z.enum(['plumbing', 'electrical', 'cleaning', 'tutoring', 'mechanic', 'legal', 'tech', 'construction', 'beauty', 'other']),
  price: z.number().min(0, 'Price must be positive'),
  price_unit: z.enum(['hour', 'day', 'fixed', 'project']),
  estimated_duration: z.string().optional(),
  service_area: z.string().optional(),
  location: z.string().optional(),
  is_available: z.boolean().optional(),
  included_items: z.array(z.string()).optional(),
  excluded_items: z.array(z.string()).optional(),
  requirements: z.array(z.string()).optional(),
});

export const bookingFormSchema = z.object({
  scheduled_date: z.string().min(1, 'Date is required'),
  scheduled_time: z.string().min(1, 'Time is required'),
  location: z.string().min(1, 'Location is required'),
  notes: z.string().max(1000, 'Notes are too long').optional(),
});

export const reviewFormSchema = z.object({
  rating: z.number().min(1, 'Rating is required').max(5, 'Maximum 5 stars'),
  comment: z.string().max(2000, 'Review is too long').optional(),
});

export const professionalProfileSchema = z.object({
  professional_title: z.string().min(1, 'Professional title is required'),
  bio: z.string().max(2000, 'Bio is too long').optional(),
  years_of_experience: z.number().min(0).max(70).optional(),
  hourly_rate: z.number().min(0).optional(),
  min_booking_fee: z.number().min(0).optional(),
  service_radius: z.number().min(0).max(500).optional(),
  emergency_available: z.boolean().optional(),
  business_address: z.string().optional(),
  response_time: z.string().optional(),
  languages: z.array(z.string()).optional(),
  portfolio_website: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  linkedin_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  github_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
});

export type ServiceFormValues = z.infer<typeof serviceFormSchema>;
export type BookingFormValues = z.infer<typeof bookingFormSchema>;
export type ReviewFormValues = z.infer<typeof reviewFormSchema>;
export type ProfessionalProfileValues = z.infer<typeof professionalProfileSchema>;
