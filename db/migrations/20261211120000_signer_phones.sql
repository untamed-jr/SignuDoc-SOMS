-- A signer's mobile number, for sending the signing link by text message as
-- well as by email (src/lib/sms.ts). Kept apart from signers so the column
-- lists there stay as they are; a number goes when its signer goes.
create table if not exists public.signer_phones (
  signer_id text primary key references public.signers(id) on delete cascade,
  phone text not null
);
