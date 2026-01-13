import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface SiteSettings {
  show_community: boolean;
  show_mentorship: boolean;
  show_classroom: boolean;
}

export const useSiteSettings = () => {
  const [settings, setSettings] = useState<SiteSettings>({
    show_community: true,
    show_mentorship: true,
    show_classroom: true,
  });
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('key, value');

      if (error) throw error;

      const settingsMap: SiteSettings = {
        show_community: true,
        show_mentorship: true,
        show_classroom: true,
      };

      data?.forEach((item: { key: string; value: boolean }) => {
        if (item.key === 'show_community') settingsMap.show_community = item.value;
        if (item.key === 'show_mentorship') settingsMap.show_mentorship = item.value;
        if (item.key === 'show_classroom') settingsMap.show_classroom = item.value;
      });

      setSettings(settingsMap);
    } catch (error) {
      console.error('Error fetching site settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (key: string, value: boolean) => {
    try {
      const { error } = await supabase
        .from('site_settings')
        .update({ value })
        .eq('key', key);

      if (error) throw error;

      setSettings(prev => ({
        ...prev,
        [key]: value,
      }));

      return { success: true };
    } catch (error) {
      console.error('Error updating site setting:', error);
      return { success: false, error };
    }
  };

  useEffect(() => {
    fetchSettings();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('site_settings_changes')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'site_settings' },
        () => {
          fetchSettings();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    settings,
    loading,
    updateSetting,
    refetch: fetchSettings,
  };
};
