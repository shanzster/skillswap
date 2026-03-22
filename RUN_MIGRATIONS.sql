-- ============================================================================
-- RUN THIS IN SUPABASE SQL EDITOR
-- These are the only migrations you need for the current app to work.
-- ============================================================================

-- ── MIGRATION 005: Inquiry / Offer System ────────────────────────────────────

CREATE TABLE IF NOT EXISTS inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES skill_swap_posts(id) ON DELETE CASCADE,
  post_owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  inquirer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'swapped')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, inquirer_id)
);

CREATE TABLE IF NOT EXISTS inquiry_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id UUID NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) > 0 AND char_length(content) <= 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_inquiries_post ON inquiries(post_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_owner ON inquiries(post_owner_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_inquirer ON inquiries(inquirer_id);
CREATE INDEX IF NOT EXISTS idx_inquiry_messages_inquiry ON inquiry_messages(inquiry_id);
CREATE INDEX IF NOT EXISTS idx_inquiry_messages_created ON inquiry_messages(created_at);

ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiry_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inquiry participants can view" ON inquiries;
DROP POLICY IF EXISTS "inquirer can create" ON inquiries;
DROP POLICY IF EXISTS "post owner can update status" ON inquiries;
DROP POLICY IF EXISTS "inquiry message participants can view" ON inquiry_messages;
DROP POLICY IF EXISTS "inquiry participants can send" ON inquiry_messages;

CREATE POLICY "inquiry participants can view"
  ON inquiries FOR SELECT
  USING (auth.uid() = post_owner_id OR auth.uid() = inquirer_id);

CREATE POLICY "inquirer can create"
  ON inquiries FOR INSERT
  WITH CHECK (auth.uid() = inquirer_id);

CREATE POLICY "post owner can update status"
  ON inquiries FOR UPDATE
  USING (auth.uid() = post_owner_id);

CREATE POLICY "inquiry message participants can view"
  ON inquiry_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM inquiries
      WHERE inquiries.id = inquiry_messages.inquiry_id
      AND (inquiries.post_owner_id = auth.uid() OR inquiries.inquirer_id = auth.uid())
    )
  );

-- Allow messaging in open AND accepted threads (not swapped)
CREATE POLICY "inquiry participants can send"
  ON inquiry_messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM inquiries
      WHERE inquiries.id = inquiry_messages.inquiry_id
      AND inquiries.status IN ('open', 'accepted')
      AND (inquiries.post_owner_id = auth.uid() OR inquiries.inquirer_id = auth.uid())
    )
  );

-- Auto-lock other inquiries when one is accepted
CREATE OR REPLACE FUNCTION handle_inquiry_accepted()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'accepted' AND OLD.status = 'open' THEN
    UPDATE inquiries
    SET status = 'swapped', updated_at = NOW()
    WHERE post_id = NEW.post_id
      AND id != NEW.id
      AND status = 'open';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_inquiry_accepted ON inquiries;
CREATE TRIGGER on_inquiry_accepted
  AFTER UPDATE ON inquiries
  FOR EACH ROW
  EXECUTE FUNCTION handle_inquiry_accepted();

-- Auto-update inquiry timestamp on new message
CREATE OR REPLACE FUNCTION update_inquiry_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE inquiries SET updated_at = NOW() WHERE id = NEW.inquiry_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_inquiry_on_message ON inquiry_messages;
CREATE TRIGGER update_inquiry_on_message
  AFTER INSERT ON inquiry_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_inquiry_timestamp();


-- ── message-images bucket (for chat image attachments) ───────────────────────

-- Add image_url column to inquiry_messages
ALTER TABLE inquiry_messages ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Relax content constraint to allow image-only messages
ALTER TABLE inquiry_messages DROP CONSTRAINT IF EXISTS inquiry_messages_content_check;
ALTER TABLE inquiry_messages ADD CONSTRAINT inquiry_messages_content_check
  CHECK (char_length(content) <= 2000);

INSERT INTO storage.buckets (id, name, public)
VALUES ('message-images', 'message-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Auth users upload message images" ON storage.objects;
DROP POLICY IF EXISTS "Public read message images" ON storage.objects;

CREATE POLICY "Auth users upload message images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'message-images' AND auth.role() = 'authenticated');

CREATE POLICY "Public read message images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'message-images');


-- ── MIGRATION 006: Post Images ────────────────────────────────────────────────

ALTER TABLE skill_swap_posts
  ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}';

-- ── Portfolio images on profiles ──────────────────────────────────────────────

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS portfolio_images TEXT[] DEFAULT '{}';

-- portfolio storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('portfolio', 'portfolio', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Auth users upload portfolio" ON storage.objects;
DROP POLICY IF EXISTS "Public read portfolio" ON storage.objects;

CREATE POLICY "Auth users upload portfolio"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'portfolio' AND auth.role() = 'authenticated');

CREATE POLICY "Public read portfolio"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolio');


-- ── STORAGE: post-images bucket ───────────────────────────────────────────────
-- Creates the bucket if it doesn't exist yet
INSERT INTO storage.buckets (id, name, public)
VALUES ('post-images', 'post-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Authenticated users can upload post images" ON storage.objects;
DROP POLICY IF EXISTS "Public can view post images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their post images" ON storage.objects;

CREATE POLICY "Authenticated users can upload post images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'post-images' AND auth.role() = 'authenticated');

CREATE POLICY "Public can view post images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'post-images');

CREATE POLICY "Users can delete their post images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'post-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ============================================================================
-- DONE. Your app should now work fully.
-- ============================================================================
