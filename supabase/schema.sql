-- =============================================================================
-- « مكتبي » (Maktabi) — Moroccan Law Firm Management Database Schema
-- Production Baseline: Proper DDL Order, Composite Foreign Keys,
-- Non-Recursive Membership Helpers, Confidential Notes RLS, and Storage Security
-- =============================================================================

DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS "pgcrypto";
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- =============================================================================
-- 1. CORE TABLES (DDL FIRST: TABLES MUST EXIST BEFORE SQL HELPER FUNCTIONS)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.firms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  logo_url text,
  address text,
  phone text,
  email text,
  bar_number text, -- رقم التسجيل بهيئة المحامين
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'lawyer', 'secretary')),
  full_name text NOT NULL,
  avatar_url text,
  phone text,
  bar_number text,
  invited_by uuid REFERENCES auth.users(id),
  joined_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT members_user_firm_unique UNIQUE(user_id, firm_id),
  CONSTRAINT members_id_firm_unique UNIQUE(id, firm_id)
);

CREATE TABLE IF NOT EXISTS public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  email text,
  address text,
  national_id text,
  client_type text DEFAULT 'individual' CHECK (client_type IN ('individual', 'company')),
  company_name text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT clients_id_firm_unique UNIQUE(id, firm_id)
);

-- =============================================================================
-- 2. CASES & OPERATIONAL TABLES WITH TENANT COMPOSITE INTEGRITY
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  client_id uuid,
  -- Basic info
  case_number text NOT NULL,
  case_type text,
  description text,
  status text DEFAULT 'active' CHECK (status IN ('active', 'archived', 'closed')),
  -- Current stage
  current_stage text DEFAULT 'first_instance'
    CHECK (current_stage IN ('first_instance', 'appeal', 'cassation')),
  -- First instance
  court_first text,                    -- المحكمة الابتدائية
  opponent_name text,
  opponent_lawyer text,
  -- Appeal stage
  appeal_case_number text,
  court_appeal text,                   -- محكمة الاستئناف
  -- Cassation stage
  cassation_case_number text,
  court_cassation text DEFAULT 'محكمة النقض بالرباط',
  -- Power of attorney (التوكيل)
  has_power_of_attorney boolean DEFAULT false,
  poa_type text CHECK (poa_type IN ('general', 'specific')),
  poa_date date,
  poa_expiry_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cases_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_cases_client_firm FOREIGN KEY (client_id, firm_id)
    REFERENCES public.clients(id, firm_id) ON DELETE SET NULL (client_id)
);

CREATE TABLE IF NOT EXISTS public.hearings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  case_id uuid NOT NULL,
  stage text DEFAULT 'first_instance'
    CHECK (stage IN ('first_instance', 'appeal', 'cassation')),
  hearing_date date NOT NULL,
  hearing_time time,
  court text,
  room text,
  notes text,
  outcome text,
  next_hearing_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT hearings_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_hearings_case_firm FOREIGN KEY (case_id, firm_id)
    REFERENCES public.cases(id, firm_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.judgments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  case_id uuid NOT NULL,
  stage text NOT NULL CHECK (stage IN ('first_instance', 'appeal', 'cassation')),
  judgment_date date NOT NULL,
  judgment_number text,
  judgment_type text CHECK (judgment_type IN (
    'granted', 'partially_granted', 'denied', 'dismissed', 'settlement', 'other'
  )),
  summary text,
  amount decimal(12,2),
  is_appealable boolean DEFAULT true,
  appeal_deadline date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT judgments_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_judgments_case_firm FOREIGN KEY (case_id, firm_id)
    REFERENCES public.cases(id, firm_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.legal_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  case_id uuid NOT NULL,
  judgment_id uuid,
  notified_party text NOT NULL,
  notified_party_type text CHECK (notified_party_type IN (
    'opponent', 'opponent_lawyer', 'client', 'other'
  )),
  notified_address text,
  notification_type text CHECK (notification_type IN (
    'personal', 'at_domicile', 'by_post', 'by_publication', 'electronic', 'other'
  )),
  agent_name text,
  agent_number text,
  requested_date date,
  served_date date,
  status text DEFAULT 'pending' CHECK (status IN (
    'pending', 'in_progress', 'served', 'failed', 'refused'
  )),
  failure_reason text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notifications_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_notifications_case_firm FOREIGN KEY (case_id, firm_id)
    REFERENCES public.cases(id, firm_id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_judgment_firm FOREIGN KEY (judgment_id, firm_id)
    REFERENCES public.judgments(id, firm_id) ON DELETE SET NULL (judgment_id)
);

CREATE TABLE IF NOT EXISTS public.executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  case_id uuid NOT NULL,
  judgment_id uuid,
  notification_id uuid,
  execution_number text,
  execution_type text CHECK (execution_type IN (
    'money_collection', 'eviction', 'asset_seizure',
    'property_seizure', 'salary_seizure', 'delivery', 'obligation_to_do', 'other'
  )),
  agent_name text,
  agent_number text,
  court text,
  judgment_amount decimal(12,2),
  collected_amount decimal(12,2) DEFAULT 0,
  requested_date date,
  started_date date,
  completed_date date,
  status text DEFAULT 'pending' CHECK (status IN (
    'pending', 'in_progress', 'partially_executed',
    'completed', 'suspended', 'failed', 'cancelled'
  )),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT executions_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_executions_case_firm FOREIGN KEY (case_id, firm_id)
    REFERENCES public.cases(id, firm_id) ON DELETE CASCADE,
  CONSTRAINT fk_executions_judgment_firm FOREIGN KEY (judgment_id, firm_id)
    REFERENCES public.judgments(id, firm_id) ON DELETE SET NULL (judgment_id),
  CONSTRAINT fk_executions_notification_firm FOREIGN KEY (notification_id, firm_id)
    REFERENCES public.legal_notifications(id, firm_id) ON DELETE SET NULL (notification_id)
);

CREATE TABLE IF NOT EXISTS public.execution_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  execution_id uuid NOT NULL,
  step_date date NOT NULL,
  step_type text CHECK (step_type IN (
    'visit', 'seizure', 'payment', 'refusal', 'absence', 'report', 'other'
  )),
  description text NOT NULL,
  amount_collected decimal(12,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT execution_steps_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_execution_steps_execution_firm FOREIGN KEY (execution_id, firm_id)
    REFERENCES public.executions(id, firm_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.case_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  case_id uuid NOT NULL,
  agreed_amount decimal(12,2),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT case_fees_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_case_fees_case_firm FOREIGN KEY (case_id, firm_id)
    REFERENCES public.cases(id, firm_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.fee_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  case_fee_id uuid NOT NULL,
  amount decimal(12,2) NOT NULL,
  payment_date date NOT NULL,
  payment_method text CHECK (payment_method IN ('cash', 'transfer', 'check', 'other')),
  reference text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fee_payments_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_fee_payments_fee_firm FOREIGN KEY (case_fee_id, firm_id)
    REFERENCES public.case_fees(id, firm_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.case_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  case_id uuid NOT NULL,
  expense_type text CHECK (expense_type IN (
    'court_fees', 'agent_fees', 'expertise_fees',
    'stamps', 'travel', 'other'
  )),
  amount decimal(12,2) NOT NULL,
  expense_date date NOT NULL,
  description text,
  receipt_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT case_expenses_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_case_expenses_case_firm FOREIGN KEY (case_id, firm_id)
    REFERENCES public.cases(id, firm_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  case_id uuid NOT NULL,
  is_confidential boolean NOT NULL DEFAULT false, -- سري للمحامين فقط
  content text NOT NULL,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notes_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_notes_case_firm FOREIGN KEY (case_id, firm_id)
    REFERENCES public.cases(id, firm_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  case_id uuid NOT NULL,
  is_confidential boolean NOT NULL DEFAULT false,
  file_name text NOT NULL,
  file_path text NOT NULL,
  file_type text,
  file_size integer,
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT attachments_id_firm_unique UNIQUE(id, firm_id),
  CONSTRAINT fk_attachments_case_firm FOREIGN KEY (case_id, firm_id)
    REFERENCES public.cases(id, firm_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('lawyer', 'secretary')),
  invited_by uuid REFERENCES auth.users(id),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT invitations_id_firm_unique UNIQUE(id, firm_id)
);

-- =============================================================================
-- 3. MEMBERSHIP HELPER FUNCTIONS (NOW CREATED SAFELY AFTER TABLES EXIST)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_current_user_firm_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT firm_id FROM public.members WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_role(p_firm_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT role FROM public.members WHERE user_id = auth.uid() AND firm_id = p_firm_id LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_firm_owner(p_firm_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.members
    WHERE user_id = auth.uid()
      AND firm_id = p_firm_id
      AND role = 'owner'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_firm_lawyer_or_owner(p_firm_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.members
    WHERE user_id = auth.uid()
      AND firm_id = p_firm_id
      AND role IN ('owner', 'lawyer')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_firm_member(p_firm_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.members
    WHERE user_id = auth.uid()
      AND firm_id = p_firm_id
  );
$$;

CREATE OR REPLACE FUNCTION public.create_new_firm_with_owner(
  p_name text,
  p_full_name text,
  p_bar_number text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_address text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id uuid;
  v_firm_id uuid;
  v_member_id uuid;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.firms (name, bar_number, phone, address)
  VALUES (p_name, p_bar_number, p_phone, p_address)
  RETURNING id INTO v_firm_id;

  INSERT INTO public.members (firm_id, user_id, role, full_name, bar_number, phone)
  VALUES (v_firm_id, v_user_id, 'owner', p_full_name, p_bar_number, p_phone)
  RETURNING id INTO v_member_id;

  RETURN jsonb_build_object(
    'firm_id', v_firm_id,
    'member_id', v_member_id,
    'role', 'owner'
  );
END;
$$;

-- =============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES — DEFAULT DENY & ZERO RECURSION
-- =============================================================================

-- Enable and FORCE RLS on all public tables
ALTER TABLE public.firms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.firms FORCE ROW LEVEL SECURITY;

ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members FORCE ROW LEVEL SECURITY;

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients FORCE ROW LEVEL SECURITY;

ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases FORCE ROW LEVEL SECURITY;

ALTER TABLE public.hearings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hearings FORCE ROW LEVEL SECURITY;

ALTER TABLE public.judgments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judgments FORCE ROW LEVEL SECURITY;

ALTER TABLE public.legal_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_notifications FORCE ROW LEVEL SECURITY;

ALTER TABLE public.executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.executions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.execution_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.execution_steps FORCE ROW LEVEL SECURITY;

ALTER TABLE public.case_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_fees FORCE ROW LEVEL SECURITY;

ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_payments FORCE ROW LEVEL SECURITY;

ALTER TABLE public.case_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_expenses FORCE ROW LEVEL SECURITY;

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes FORCE ROW LEVEL SECURITY;

ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments FORCE ROW LEVEL SECURITY;

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations FORCE ROW LEVEL SECURITY;

-- 4.1 FIRMS POLICIES
DROP POLICY IF EXISTS "firms_select" ON public.firms;
CREATE POLICY "firms_select" ON public.firms FOR SELECT
  USING (id IN (SELECT public.get_current_user_firm_ids()));

DROP POLICY IF EXISTS "firms_update" ON public.firms;
CREATE POLICY "firms_update" ON public.firms FOR UPDATE
  USING (public.is_firm_owner(id))
  WITH CHECK (public.is_firm_owner(id));

DROP POLICY IF EXISTS "firms_delete" ON public.firms;
CREATE POLICY "firms_delete" ON public.firms FOR DELETE
  USING (public.is_firm_owner(id));

-- 4.2 MEMBERS POLICIES (OWNERS ALONE ADMINISTER; NO RECURSION; NO ESCALATION)
DROP POLICY IF EXISTS "members_select" ON public.members;
CREATE POLICY "members_select" ON public.members FOR SELECT
  USING (firm_id IN (SELECT public.get_current_user_firm_ids()));

DROP POLICY IF EXISTS "members_insert_owner_only" ON public.members;
CREATE POLICY "members_insert_owner_only" ON public.members FOR INSERT
  WITH CHECK (public.is_firm_owner(firm_id));

DROP POLICY IF EXISTS "members_update_owner_only" ON public.members;
CREATE POLICY "members_update_owner_only" ON public.members FOR UPDATE
  USING (public.is_firm_owner(firm_id))
  WITH CHECK (public.is_firm_owner(firm_id));

DROP POLICY IF EXISTS "members_delete_owner_only" ON public.members;
CREATE POLICY "members_delete_owner_only" ON public.members FOR DELETE
  USING (public.is_firm_owner(firm_id));

-- 4.3 CLIENTS POLICIES
DROP POLICY IF EXISTS "clients_select" ON public.clients;
CREATE POLICY "clients_select" ON public.clients FOR SELECT
  USING (firm_id IN (SELECT public.get_current_user_firm_ids()));

DROP POLICY IF EXISTS "clients_insert" ON public.clients;
CREATE POLICY "clients_insert" ON public.clients FOR INSERT
  WITH CHECK (public.is_firm_member(firm_id));

DROP POLICY IF EXISTS "clients_update" ON public.clients;
CREATE POLICY "clients_update" ON public.clients FOR UPDATE
  USING (public.is_firm_lawyer_or_owner(firm_id))
  WITH CHECK (public.is_firm_lawyer_or_owner(firm_id));

DROP POLICY IF EXISTS "clients_delete" ON public.clients;
CREATE POLICY "clients_delete" ON public.clients FOR DELETE
  USING (public.is_firm_owner(firm_id));

-- 4.4 CASES POLICIES
DROP POLICY IF EXISTS "cases_select" ON public.cases;
CREATE POLICY "cases_select" ON public.cases FOR SELECT
  USING (firm_id IN (SELECT public.get_current_user_firm_ids()));

DROP POLICY IF EXISTS "cases_insert" ON public.cases;
CREATE POLICY "cases_insert" ON public.cases FOR INSERT
  WITH CHECK (public.is_firm_member(firm_id));

DROP POLICY IF EXISTS "cases_update" ON public.cases;
CREATE POLICY "cases_update" ON public.cases FOR UPDATE
  USING (public.is_firm_lawyer_or_owner(firm_id))
  WITH CHECK (public.is_firm_lawyer_or_owner(firm_id));

DROP POLICY IF EXISTS "cases_delete" ON public.cases;
CREATE POLICY "cases_delete" ON public.cases FOR DELETE
  USING (public.is_firm_owner(firm_id));

-- 4.5 OPERATIONAL SUB-TABLES (HEARINGS, JUDGMENTS, NOTIFICATIONS, EXECUTIONS, STEPS, FEES, EXPENSES)
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'hearings',
    'judgments',
    'legal_notifications',
    'executions',
    'execution_steps',
    'case_fees',
    'fee_payments',
    'case_expenses'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "%I_select" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "%I_select" ON public.%I FOR SELECT USING (firm_id IN (SELECT public.get_current_user_firm_ids()));', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "%I_insert" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "%I_insert" ON public.%I FOR INSERT WITH CHECK (public.is_firm_member(firm_id));', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "%I_update" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "%I_update" ON public.%I FOR UPDATE USING (public.is_firm_lawyer_or_owner(firm_id)) WITH CHECK (public.is_firm_lawyer_or_owner(firm_id));', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "%I_delete" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "%I_delete" ON public.%I FOR DELETE USING (public.is_firm_owner(firm_id));', tbl, tbl);
  END LOOP;
END $$;

-- 4.6 NOTES POLICIES (CONFIDENTIAL NOTES INVISIBLE TO SECRETARY IN DB)
DROP POLICY IF EXISTS "notes_select" ON public.notes;
CREATE POLICY "notes_select" ON public.notes FOR SELECT
  USING (
    firm_id IN (SELECT public.get_current_user_firm_ids())
    AND (
      is_confidential = false
      OR public.is_firm_lawyer_or_owner(firm_id)
    )
  );

DROP POLICY IF EXISTS "notes_insert" ON public.notes;
CREATE POLICY "notes_insert" ON public.notes FOR INSERT
  WITH CHECK (
    public.is_firm_member(firm_id)
    AND (
      is_confidential = false
      OR public.is_firm_lawyer_or_owner(firm_id)
    )
  );

DROP POLICY IF EXISTS "notes_update" ON public.notes;
CREATE POLICY "notes_update" ON public.notes FOR UPDATE
  USING (
    (public.is_firm_lawyer_or_owner(firm_id) OR created_by = auth.uid())
    AND (
      is_confidential = false
      OR public.is_firm_lawyer_or_owner(firm_id)
    )
  )
  WITH CHECK (
    public.is_firm_member(firm_id)
    AND (
      is_confidential = false
      OR public.is_firm_lawyer_or_owner(firm_id)
    )
  );

DROP POLICY IF EXISTS "notes_delete" ON public.notes;
CREATE POLICY "notes_delete" ON public.notes FOR DELETE
  USING (public.is_firm_owner(firm_id));

-- 4.7 ATTACHMENTS POLICIES (CONFIDENTIAL ATTACHMENTS FILTERED IN DB)
DROP POLICY IF EXISTS "attachments_select" ON public.attachments;
CREATE POLICY "attachments_select" ON public.attachments FOR SELECT
  USING (
    firm_id IN (SELECT public.get_current_user_firm_ids())
    AND (
      is_confidential = false
      OR public.is_firm_lawyer_or_owner(firm_id)
    )
  );

DROP POLICY IF EXISTS "attachments_insert" ON public.attachments;
CREATE POLICY "attachments_insert" ON public.attachments FOR INSERT
  WITH CHECK (
    public.is_firm_member(firm_id)
    AND (
      is_confidential = false
      OR public.is_firm_lawyer_or_owner(firm_id)
    )
  );

DROP POLICY IF EXISTS "attachments_update" ON public.attachments;
CREATE POLICY "attachments_update" ON public.attachments FOR UPDATE
  USING (public.is_firm_lawyer_or_owner(firm_id))
  WITH CHECK (public.is_firm_lawyer_or_owner(firm_id));

DROP POLICY IF EXISTS "attachments_delete" ON public.attachments;
CREATE POLICY "attachments_delete" ON public.attachments FOR DELETE
  USING (public.is_firm_owner(firm_id));

-- 4.8 INVITATIONS POLICIES (OWNER ONLY)
DROP POLICY IF EXISTS "invitations_select" ON public.invitations;
CREATE POLICY "invitations_select" ON public.invitations FOR SELECT
  USING (public.is_firm_lawyer_or_owner(firm_id));

DROP POLICY IF EXISTS "invitations_insert" ON public.invitations;
CREATE POLICY "invitations_insert" ON public.invitations FOR INSERT
  WITH CHECK (public.is_firm_owner(firm_id));

DROP POLICY IF EXISTS "invitations_update" ON public.invitations;
CREATE POLICY "invitations_update" ON public.invitations FOR UPDATE
  USING (public.is_firm_owner(firm_id))
  WITH CHECK (public.is_firm_owner(firm_id));

DROP POLICY IF EXISTS "invitations_delete" ON public.invitations;
CREATE POLICY "invitations_delete" ON public.invitations FOR DELETE
  USING (public.is_firm_owner(firm_id));

-- =============================================================================
-- 5. SUPABASE STORAGE RLS POLICIES FOR PRIVATE ATTACHMENTS
-- =============================================================================
-- Enforces:
-- 1. Valid firm UUID and case UUID path prefixes: firm-attachments/{firm_id}/{case_id}/{filename}
-- 2. Existence of a corresponding public.attachments row matching file and caller's tenant
-- 3. Confidential attachments invisible to non-lawyers
-- 4. Prevention of cross-firm object movement and metadata forgery

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'buckets') THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'firm-attachments',
      'firm-attachments',
      false,
      26214400, -- 25 MB
      ARRAY[
        'application/pdf',
        'image/jpeg',
        'image/png',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ]
    )
    ON CONFLICT (id) DO UPDATE SET
      public = false,
      file_size_limit = 26214400;

    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
    ALTER TABLE storage.objects FORCE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "storage_select_firm_attachments" ON storage.objects;
    CREATE POLICY "storage_select_firm_attachments"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
      bucket_id = 'firm-attachments'
      AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND (storage.foldername(name))[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND ((storage.foldername(name))[1])::uuid IN (SELECT public.get_current_user_firm_ids())
      AND EXISTS (
        SELECT 1 FROM public.attachments a
        WHERE a.firm_id = ((storage.foldername(name))[1])::uuid
          AND a.case_id = ((storage.foldername(name))[2])::uuid
          AND (a.file_path = name OR a.file_name = storage.filename(name))
          AND (
            a.is_confidential = false
            OR public.is_firm_lawyer_or_owner(a.firm_id)
          )
      )
    );

    DROP POLICY IF EXISTS "storage_insert_firm_attachments" ON storage.objects;
    CREATE POLICY "storage_insert_firm_attachments"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'firm-attachments'
      AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND (storage.foldername(name))[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND ((storage.foldername(name))[1])::uuid IN (SELECT public.get_current_user_firm_ids())
      AND EXISTS (
        SELECT 1 FROM public.cases c
        WHERE c.id = ((storage.foldername(name))[2])::uuid
          AND c.firm_id = ((storage.foldername(name))[1])::uuid
      )
    );

    DROP POLICY IF EXISTS "storage_update_firm_attachments" ON storage.objects;
    CREATE POLICY "storage_update_firm_attachments"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
      bucket_id = 'firm-attachments'
      AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_firm_lawyer_or_owner(((storage.foldername(name))[1])::uuid)
    )
    WITH CHECK (
      bucket_id = 'firm-attachments'
      AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_firm_lawyer_or_owner(((storage.foldername(name))[1])::uuid)
    );

    DROP POLICY IF EXISTS "storage_delete_firm_attachments" ON storage.objects;
    CREATE POLICY "storage_delete_firm_attachments"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
      bucket_id = 'firm-attachments'
      AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_firm_owner(((storage.foldername(name))[1])::uuid)
    );
  END IF;
END $$;
