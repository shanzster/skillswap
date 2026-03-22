-- Add images array to skill_swap_posts
ALTER TABLE skill_swap_posts
  ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}';

-- Storage bucket for post images (run in Supabase dashboard if bucket doesn't exist)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('post-images', 'post-images', true)
-- ON CONFLICT (id) DO NOTHING;

-- RLS for post-images bucket
-- Allow authenticated users to upload
CREATE POLICY "Authenticated users can upload post images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'post-images' AND auth.role() = 'authenticated');

-- Allow public read
CREATE POLICY "Public can view post images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'post-images');

-- Allow owners to delete their images
CREATE POLICY "Users can delete their post images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'post-images' AND auth.uid()::text = (storage.foldername(name))[1]);
