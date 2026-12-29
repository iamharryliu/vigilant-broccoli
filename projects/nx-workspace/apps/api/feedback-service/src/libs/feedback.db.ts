import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { FeedbackApp, FeedbackType } from '@vigilant-broccoli/common-js';
import { getEnvironmentVariable } from '@vigilant-broccoli/common-node';
import { getSupabaseUrl } from '@vigilant-broccoli/infrastructure';

const FEEDBACK_TICKETS_TABLE = 'feedback_tickets';

export type NewFeedbackTicket = {
  app: FeedbackApp;
  type: FeedbackType;
  message: string;
  url: string;
  user_agent: string;
  console_errors: string[] | null;
};

let client: SupabaseClient | null = null;

// Created on first use so the smoke boot needs no reachable database.
const getClient = (): SupabaseClient => {
  if (client) return client;
  const secretKey = getEnvironmentVariable('SUPABASE_SECRET_KEY');
  if (!secretKey) {
    throw new Error('Supabase credentials are not configured');
  }
  client = createClient(getSupabaseUrl(), secretKey, {
    auth: { persistSession: false },
  });
  return client;
};

export const insertFeedbackTicket = async (
  ticket: NewFeedbackTicket,
): Promise<string> => {
  const { data, error } = await getClient()
    .from(FEEDBACK_TICKETS_TABLE)
    .insert(ticket)
    .select('id')
    .single<{ id: string }>();
  if (error) throw error;
  return data.id;
};
