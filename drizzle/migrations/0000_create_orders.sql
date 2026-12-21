CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number bigint GENERATED ALWAYS AS IDENTITY (START WITH 1001) UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  customer_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  postal_code text NOT NULL,
  city text NOT NULL,
  province text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  potpourri_color text NOT NULL,
  bow_color text NOT NULL,
  box_size text NOT NULL,
  items jsonb NOT NULL,
  items_summary text NOT NULL,
  total_cents integer NOT NULL,
  sheet_synced boolean NOT NULL DEFAULT false
);
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE INDEX orders_created_at_idx ON public.orders (created_at DESC);