import { supabase } from '../../../lib/supabase';

export interface GameHistoryItem {
  id: string;
  startedAt: string;
  status: 'completed' | 'cancelled';
  winner: string | null;
  options: string[];
  players: string[];
}
export interface GameHistory {
  total: number;
  completed: number;
  hosted: number;
  unknownHost: number;
  games: GameHistoryItem[];
}
export async function getGameHistory(offset: number): Promise<GameHistory> {
  const { data, error } = await supabase.rpc('get_my_game_history', { p_limit: 20, p_offset: offset });
  if (error || !data) throw new Error('Oyun geçmişi yüklenemedi.');
  return data as GameHistory;
}
export async function updateUsername(username: string): Promise<string> {
  const { data, error } = await supabase.rpc('update_my_username', { p_username: username });
  if (error || typeof data !== 'string') throw new Error('Kullanıcı adı kaydedilemedi.');
  return data;
}
export async function refreshProfileSession() {
  const { error } = await supabase.auth.refreshSession();
  if (error) throw error;
}
