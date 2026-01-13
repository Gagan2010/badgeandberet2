-- Add show_classroom setting
INSERT INTO public.site_settings (key, value, description)
VALUES ('show_classroom', true, 'Show Classroom link in navigation for candidates')
ON CONFLICT (key) DO NOTHING;