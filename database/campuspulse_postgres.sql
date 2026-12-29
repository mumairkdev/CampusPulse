--
-- PostgreSQL database dump
--

\restrict zro3zdggDxXm61JPYWYYazEsaDt861ZZck0IkESgwDPSaJPLCqaC0ehqc2HEc58

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: enforce_complaint_status_transition(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.enforce_complaint_status_transition() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NEW.status = OLD.status THEN
    RAISE EXCEPTION 'Duplicate status transition from % to %', OLD.status, NEW.status
      USING ERRCODE = 'P0001';
  END IF;

  IF NOT (
    (OLD.status = 'New' AND NEW.status = 'Under Review') OR
    (OLD.status = 'Under Review' AND NEW.status = 'In Progress')
  ) THEN
    RAISE EXCEPTION 'Invalid status transition from % to %', OLD.status, NEW.status
      USING ERRCODE = 'P0001';
  END IF;

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;


--
-- Name: set_complaint_public_number(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_complaint_public_number() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NEW.public_number IS NULL OR NEW.public_number = '' THEN
    NEW.public_number := 'CP-' || LPAD(nextval('public.complaint_number_seq')::TEXT, 3, '0');
  END IF;
  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    id bigint NOT NULL,
    name character varying(80) NOT NULL
);


--
-- Name: categories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.categories_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.categories_id_seq OWNED BY public.categories.id;


--
-- Name: complaint_number_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.complaint_number_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: complaints; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.complaints (
    id bigint NOT NULL,
    public_number character varying(20) NOT NULL,
    reporter_id bigint NOT NULL,
    location_id bigint NOT NULL,
    category_id bigint NOT NULL,
    assigned_manager_id bigint NOT NULL,
    title character varying(150) NOT NULL,
    description text NOT NULL,
    status character varying(30) DEFAULT 'New'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_complaints_status CHECK (((status)::text = ANY ((ARRAY['New'::character varying, 'Under Review'::character varying, 'In Progress'::character varying])::text[]))),
    CONSTRAINT complaints_description_check CHECK ((char_length(TRIM(BOTH FROM description)) >= 10))
);


--
-- Name: complaints_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.complaints_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: complaints_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.complaints_id_seq OWNED BY public.complaints.id;


--
-- Name: locations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.locations (
    id bigint NOT NULL,
    name character varying(100) NOT NULL
);


--
-- Name: locations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.locations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: locations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.locations_id_seq OWNED BY public.locations.id;


--
-- Name: management_scopes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.management_scopes (
    id bigint NOT NULL,
    manager_user_id bigint NOT NULL,
    scope_name character varying(100) NOT NULL,
    is_active boolean DEFAULT true NOT NULL
);


--
-- Name: management_scopes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.management_scopes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: management_scopes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.management_scopes_id_seq OWNED BY public.management_scopes.id;


--
-- Name: status_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.status_history (
    id bigint NOT NULL,
    complaint_id bigint NOT NULL,
    changed_by bigint,
    previous_status character varying(30),
    new_status character varying(30) NOT NULL,
    changed_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: status_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.status_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: status_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.status_history_id_seq OWNED BY public.status_history.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    full_name character varying(120) NOT NULL,
    email character varying(150) NOT NULL,
    password_hash text NOT NULL,
    role character varying(30) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['student'::character varying, 'faculty'::character varying, 'management'::character varying])::text[])))
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: categories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories ALTER COLUMN id SET DEFAULT nextval('public.categories_id_seq'::regclass);


--
-- Name: complaints id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints ALTER COLUMN id SET DEFAULT nextval('public.complaints_id_seq'::regclass);


--
-- Name: locations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations ALTER COLUMN id SET DEFAULT nextval('public.locations_id_seq'::regclass);


--
-- Name: management_scopes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.management_scopes ALTER COLUMN id SET DEFAULT nextval('public.management_scopes_id_seq'::regclass);


--
-- Name: status_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.status_history ALTER COLUMN id SET DEFAULT nextval('public.status_history_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.categories (id, name) VALUES (1, 'Classroom Equipment');
INSERT INTO public.categories (id, name) VALUES (2, 'Plumbing');
INSERT INTO public.categories (id, name) VALUES (3, 'Cleaning');
INSERT INTO public.categories (id, name) VALUES (4, 'Electrical');
INSERT INTO public.categories (id, name) VALUES (5, 'Furniture');
INSERT INTO public.categories (id, name) VALUES (6, 'Air Conditioning');
INSERT INTO public.categories (id, name) VALUES (7, 'IT & Computer Labs');
INSERT INTO public.categories (id, name) VALUES (8, 'Infrastructure');
INSERT INTO public.categories (id, name) VALUES (9, 'Safety & Security');
INSERT INTO public.categories (id, name) VALUES (10, 'Other');
INSERT INTO public.categories (id, name) VALUES (11, 'Prayer Facilities');
INSERT INTO public.categories (id, name) VALUES (12, 'Washroom Supplies');
INSERT INTO public.categories (id, name) VALUES (13, 'Locks & Privacy');
INSERT INTO public.categories (id, name) VALUES (14, 'Ventilation');
INSERT INTO public.categories (id, name) VALUES (15, 'Audio & Visual Equipment');
INSERT INTO public.categories (id, name) VALUES (16, 'Networking Equipment');


--
-- Data for Name: complaints; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: locations; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.locations (id, name) VALUES (1, 'Academic Block');
INSERT INTO public.locations (id, name) VALUES (2, 'Computer Lab 1');
INSERT INTO public.locations (id, name) VALUES (3, 'Hostel');
INSERT INTO public.locations (id, name) VALUES (4, 'Canteen');


--
-- Data for Name: management_scopes; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.management_scopes (id, manager_user_id, scope_name, is_active) VALUES (1, 1, 'CS Management', true);
INSERT INTO public.management_scopes (id, manager_user_id, scope_name, is_active) VALUES (2, 2, 'Hostel Management', true);
INSERT INTO public.management_scopes (id, manager_user_id, scope_name, is_active) VALUES (3, 3, 'Canteen Management', true);
INSERT INTO public.management_scopes (id, manager_user_id, scope_name, is_active) VALUES (4, 4, 'Facilities Management', true);


--
-- Data for Name: status_history; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.users (id, full_name, email, password_hash, role, is_active, created_at) VALUES (1, 'CS Manager', 'cs.manager@nsu.edu.pk', 'hashed_pass_1', 'management', true, '2026-12-28 19:43:24.490724+05');
INSERT INTO public.users (id, full_name, email, password_hash, role, is_active, created_at) VALUES (2, 'Hostel Manager', 'hostel.manager@nsu.edu.pk', 'hashed_pass_2', 'management', true, '2026-12-28 19:43:24.490724+05');
INSERT INTO public.users (id, full_name, email, password_hash, role, is_active, created_at) VALUES (3, 'Canteen Manager', 'canteen.manager@nsu.edu.pk', 'hashed_pass_3', 'management', true, '2026-12-28 19:43:24.490724+05');
INSERT INTO public.users (id, full_name, email, password_hash, role, is_active, created_at) VALUES (4, 'Facilities Manager', 'facilities.manager@nsu.edu.pk', 'hashed_pass_4', 'management', true, '2026-12-28 19:43:24.490724+05');
INSERT INTO public.users (id, full_name, email, password_hash, role, is_active, created_at) VALUES (5, 'Student User', 'student@nsu.edu.pk', 'hashed_pass_5', 'student', true, '2026-12-28 19:43:24.490724+05');
INSERT INTO public.users (id, full_name, email, password_hash, role, is_active, created_at) VALUES (6, 'Faculty User', 'faculty@nsu.edu.pk', 'hashed_pass_6', 'faculty', true, '2026-12-28 19:43:24.490724+05');


--
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.categories_id_seq', 16, true);


--
-- Name: complaint_number_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.complaint_number_seq', 3, true);


--
-- Name: complaints_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.complaints_id_seq', 3, true);


--
-- Name: locations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.locations_id_seq', 4, true);


--
-- Name: management_scopes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.management_scopes_id_seq', 4, true);


--
-- Name: status_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.status_history_id_seq', 1, false);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 6, true);


--
-- Name: categories categories_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_name_key UNIQUE (name);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: complaints complaints_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_pkey PRIMARY KEY (id);


--
-- Name: complaints complaints_public_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_public_number_key UNIQUE (public_number);


--
-- Name: locations locations_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations
    ADD CONSTRAINT locations_name_key UNIQUE (name);


--
-- Name: locations locations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations
    ADD CONSTRAINT locations_pkey PRIMARY KEY (id);


--
-- Name: management_scopes management_scopes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.management_scopes
    ADD CONSTRAINT management_scopes_pkey PRIMARY KEY (id);


--
-- Name: status_history status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.status_history
    ADD CONSTRAINT status_history_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: complaints trg_enforce_complaint_status_transition; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_enforce_complaint_status_transition BEFORE UPDATE OF status ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.enforce_complaint_status_transition();


--
-- Name: complaints trg_set_complaint_public_number; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_set_complaint_public_number BEFORE INSERT ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.set_complaint_public_number();


--
-- Name: complaints complaints_assigned_manager_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_assigned_manager_id_fkey FOREIGN KEY (assigned_manager_id) REFERENCES public.users(id);


--
-- Name: complaints complaints_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id);


--
-- Name: complaints complaints_location_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_location_id_fkey FOREIGN KEY (location_id) REFERENCES public.locations(id);


--
-- Name: complaints complaints_reporter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES public.users(id);


--
-- Name: management_scopes management_scopes_manager_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.management_scopes
    ADD CONSTRAINT management_scopes_manager_user_id_fkey FOREIGN KEY (manager_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: status_history status_history_changed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.status_history
    ADD CONSTRAINT status_history_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES public.users(id);


--
-- Name: status_history status_history_complaint_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.status_history
    ADD CONSTRAINT status_history_complaint_id_fkey FOREIGN KEY (complaint_id) REFERENCES public.complaints(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict zro3zdggDxXm61JPYWYYazEsaDt861ZZck0IkESgwDPSaJPLCqaC0ehqc2HEc58

