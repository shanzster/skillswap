-- Inquiry system for SkillSwap
-- Replaces free-form conversations with post-linked inquiries

-- Each inquiry is tied to a specific post
CREATE TABLE IF NOT EXISTS inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES skill_swap_posts(id) ON DELETE CASCADE,
  post_owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  inquirer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'swapped')),
  -- 'open'    = active negotiation
  -- 'accepted'= post owner accepted this offer (swap confirmed)
  -- 'swapped' = another inquiry was accepted, this one is locked
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, inquirer_id) -- one inquiry per person per post
);

-- Messages within an inquiry thread
CREATE TABLE IF NOT EXISTS inquiry_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id UUID NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) > 0 AND char_length(content) <= 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_inquiries_post ON inquiries(post_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_owner ON inquiries(post_owner_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_inquirer ON inquiries(inquirer_id);
CREATE INDEX IF NOT EXISTS idx_inquiry_messages_inquiry ON inquiry_messages(inquiry_id);
CREATE INDEX IF NOT EXISTS idx_inquiry_messages_created ON inquiry_messages(created_at);

-- RLS
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiry_messages ENABLE ROW LEVEL SECURITY;

-- Inquiries: visible to post owner and inquirer
CREATE POLICY "inquiry participants can view"
  ON inquiries FOR SELECT
  USING (auth.uid() = post_owner_id OR auth.uid() = inquirer_id);

-- Inquiries: inquirer can create
CREATE POLICY "inquirer can create"
  ON inquiries FOR INSERT
  WITH CHECK (auth.uid() = inquirer_id);

-- Inquiries: post owner can update status
CREATE POLICY "post owner can update status"
  ON inquiries FOR UPDATE
  USING (auth.uid() = post_owner_id);

-- Inquiry messages: participants can view
CREATE POLICY "inquiry message participants can view"
  ON inquiry_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM inquiries
      WHERE inquiries.id = inquiry_messages.inquiry_id
      AND (inquiries.post_owner_id = auth.uid() OR inquiries.inquirer_id = auth.uid())
    )
  );

-- Inquiry messages: participants can send (open or accepted threads)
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

-- Function: when an inquiry is accepted, mark all other inquiries on that post as 'swapped'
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

CREATE TRIGGER on_inquiry_accepted
  AFTER UPDATE ON inquiries
  FOR EACH ROW
  EXECUTE FUNCTION handle_inquiry_accepted();

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_inquiry_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE inquiries SET updated_at = NOW() WHERE id = NEW.inquiry_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_inquiry_on_message
  AFTER INSERT ON inquiry_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_inquiry_timestamp();
