-- Estructura completa de la base de Aparta: tablas, funciones, llaves,
-- índices y seguridad por filas. Sin datos.
--
-- Úsalo para un proyecto NUEVO de Supabase: SQL Editor → New query → pega
-- todo esto → Run. Con esto basta; los demás archivos de esta carpeta son
-- el historial de cambios de la base que ya existe y NO se corren después
-- (algunos regresarían funciones a versiones viejas).
--
-- Lo que no va aquí: el bucket «fotos» de Storage y la configuración de
-- Auth (ver README). Exportado con pg_dump --schema-only --no-owner
-- --no-privileges; se quitaron las líneas propias de psql (\restrict) y el
-- CREATE SCHEMA public, que ya existe en todo proyecto de Supabase.

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.12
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



SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: prendas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.prendas (
    id text NOT NULL,
    nombre text NOT NULL,
    talla text NOT NULL,
    precio numeric(10,2) NOT NULL,
    anticipo numeric(10,2) NOT NULL,
    foto text,
    estado text DEFAULT 'disponible'::text NOT NULL,
    bloqueada_hasta timestamp with time zone,
    cobro_id text,
    pago_id text,
    creada_en timestamp with time zone DEFAULT now() NOT NULL,
    bloqueo_id uuid,
    vendedor_id uuid,
    archivada_en timestamp with time zone,
    modo_pago text DEFAULT 'anticipo'::text NOT NULL,
    tipo_pago text,
    monto_cobro numeric(10,2),
    codigo_entrega text,
    entregada_en timestamp with time zone,
    CONSTRAINT prendas_estado_check CHECK ((estado = ANY (ARRAY['disponible'::text, 'bloqueada'::text, 'apartada'::text]))),
    CONSTRAINT prendas_modo_pago_check CHECK ((modo_pago = ANY (ARRAY['anticipo'::text, 'completo'::text, 'ambos'::text]))),
    CONSTRAINT prendas_tipo_pago_check CHECK (((tipo_pago IS NULL) OR (tipo_pago = ANY (ARRAY['anticipo'::text, 'completo'::text]))))
);


--
-- Name: apartar_prenda(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.apartar_prenda(p_id text, p_minutos integer) RETURNS SETOF public.prendas
    LANGUAGE sql
    AS $$
  update prendas
     set estado          = 'bloqueada',
         bloqueada_hasta = now() + make_interval(mins => p_minutos),
         bloqueo_id      = gen_random_uuid(),
         cobro_id        = null           -- un bloqueo nuevo no hereda el cobro viejo
   where id = p_id
     and archivada_en is null             -- nunca una prenda archivada
     and (
           estado = 'disponible'
        or (estado = 'bloqueada' and bloqueada_hasta < now())   -- bloqueo vencido
         )
  returning *;
$$;


--
-- Name: permitir_intento(text, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.permitir_intento(p_ip text, p_max integer, p_minutos integer) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
declare
  v_huella text := encode(sha256(convert_to(p_ip, 'UTF8')), 'hex');
  v_recientes integer;
begin
  perform pg_advisory_xact_lock(hashtext('apartar:' || v_huella));
  delete from intentos_apartar where creado_en < now() - interval '1 day';
  select count(*) into v_recientes
    from intentos_apartar
   where huella = v_huella
     and creado_en > now() - make_interval(mins => p_minutos);
  if v_recientes >= p_max then
    return false;
  end if;
  insert into intentos_apartar (huella) values (v_huella);
  return true;
end;
$$;


--
-- Name: registrar_pago(text, text, numeric, timestamp with time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_pago(p_cobro_id text, p_pago_id text, p_monto numeric, p_pagado_en timestamp with time zone) RETURNS text
    LANGUAGE plpgsql
    AS $$
declare
  v_filas integer;
  v_prenda text;
  v_resultado text;
  v_letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_codigo text := '';
begin
  insert into pagos (pago_id, cobro_id, monto, pagado_en, resultado)
  values (p_pago_id, p_cobro_id, p_monto, p_pagado_en, 'pendiente')
  on conflict (pago_id) do nothing;
  get diagnostics v_filas = row_count;
  if v_filas = 0 then
    return 'duplicado';
  end if;

  select p.id into v_prenda
    from prendas p
   where p.cobro_id = p_cobro_id
      or exists (
           select 1 from cobros_push c
            where c.pn_id = p_cobro_id
              and c.prenda_id = p.id
              and c.bloqueo_id = p.bloqueo_id
         )
   limit 1;

  if v_prenda is null then
    v_resultado := 'cobro_desconocido';
  else
    for i in 1..4 loop
      v_codigo := v_codigo || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1);
    end loop;

    update prendas
       set estado = 'apartada',
           pago_id = p_pago_id,
           bloqueada_hasta = null,
           codigo_entrega = v_codigo
     where id = v_prenda
       and estado = 'bloqueada'
       and coalesce(monto_cobro, anticipo) <= p_monto;
    get diagnostics v_filas = row_count;

    if v_filas = 1 then
      v_resultado := 'apartada';
    elsif exists (select 1 from prendas where id = v_prenda and estado = 'bloqueada') then
      v_resultado := 'monto_insuficiente';
    else
      v_resultado := 'prenda_no_disponible';
    end if;
  end if;

  update pagos set resultado = v_resultado where pago_id = p_pago_id;
  return v_resultado;
end;
$$;


--
-- Name: cobros_push; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cobros_push (
    pn_id text NOT NULL,
    prenda_id text NOT NULL,
    bloqueo_id uuid NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: intentos_apartar; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.intentos_apartar (
    id bigint NOT NULL,
    huella text NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: intentos_apartar_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.intentos_apartar ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.intentos_apartar_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: pagos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pagos (
    pago_id text NOT NULL,
    cobro_id text NOT NULL,
    monto numeric(10,2) NOT NULL,
    pagado_en timestamp with time zone,
    resultado text NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: tiendas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tiendas (
    vendedor_id uuid NOT NULL,
    nombre text NOT NULL,
    instagram text,
    creada_en timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tiendas_instagram_check CHECK ((instagram ~ '^[A-Za-z0-9._]{1,30}$'::text)),
    CONSTRAINT tiendas_nombre_check CHECK (((char_length(nombre) >= 1) AND (char_length(nombre) <= 40)))
);


--
-- Name: cobros_push cobros_push_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cobros_push
    ADD CONSTRAINT cobros_push_pkey PRIMARY KEY (pn_id);


--
-- Name: intentos_apartar intentos_apartar_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.intentos_apartar
    ADD CONSTRAINT intentos_apartar_pkey PRIMARY KEY (id);


--
-- Name: pagos pagos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos
    ADD CONSTRAINT pagos_pkey PRIMARY KEY (pago_id);


--
-- Name: prendas prendas_pago_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prendas
    ADD CONSTRAINT prendas_pago_id_key UNIQUE (pago_id);


--
-- Name: prendas prendas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prendas
    ADD CONSTRAINT prendas_pkey PRIMARY KEY (id);


--
-- Name: tiendas tiendas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tiendas
    ADD CONSTRAINT tiendas_pkey PRIMARY KEY (vendedor_id);


--
-- Name: cobros_push_bloqueo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX cobros_push_bloqueo ON public.cobros_push USING btree (bloqueo_id);


--
-- Name: intentos_apartar_huella_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX intentos_apartar_huella_fecha ON public.intentos_apartar USING btree (huella, creado_en);


--
-- Name: prendas_vendedor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX prendas_vendedor_id ON public.prendas USING btree (vendedor_id);


--
-- Name: cobros_push cobros_push_prenda_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cobros_push
    ADD CONSTRAINT cobros_push_prenda_id_fkey FOREIGN KEY (prenda_id) REFERENCES public.prendas(id);


--
-- Name: prendas prendas_vendedor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prendas
    ADD CONSTRAINT prendas_vendedor_id_fkey FOREIGN KEY (vendedor_id) REFERENCES auth.users(id);


--
-- Name: tiendas tiendas_vendedor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tiendas
    ADD CONSTRAINT tiendas_vendedor_id_fkey FOREIGN KEY (vendedor_id) REFERENCES auth.users(id);


--
-- Name: cobros_push; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.cobros_push ENABLE ROW LEVEL SECURITY;

--
-- Name: intentos_apartar; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.intentos_apartar ENABLE ROW LEVEL SECURITY;

--
-- Name: pagos; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.pagos ENABLE ROW LEVEL SECURITY;

--
-- Name: prendas; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.prendas ENABLE ROW LEVEL SECURITY;

--
-- Name: tiendas; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tiendas ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--


