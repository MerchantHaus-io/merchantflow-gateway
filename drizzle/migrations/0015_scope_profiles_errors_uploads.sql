ALTER POLICY "Users can view all profiles" ON public.profiles TO authenticated
  USING (id = (select auth.uid()) OR (select public.is_internal_staff()));

ALTER POLICY "Anyone can report a client error" ON public.client_errors
  WITH CHECK (
    ((user_id IS NULL AND user_email IS NULL) OR user_id = (select auth.uid()))
    AND length(message) <= 4000
    AND coalesce(length(stack), 0) <= 20000
    AND coalesce(length(component_stack), 0) <= 20000
    AND length(error_id) <= 100
  );

ALTER POLICY "Anyone can upload a scoping PDF" ON storage.objects TO authenticated
  WITH CHECK (bucket_id = 'scoping-documents' AND (select public.is_internal_staff()) AND owner_id = (select auth.uid()::text));

ALTER POLICY "Authenticated users can upload chat attachments" ON storage.objects TO authenticated
  WITH CHECK (bucket_id = 'chat-attachments' AND (select public.is_internal_staff()) AND (select public.current_tenant_id()) IS NOT NULL AND owner_id = (select auth.uid()::text));

ALTER POLICY "Authenticated users can upload documents" ON storage.objects TO authenticated
  WITH CHECK (bucket_id = 'opportunity-documents' AND (select public.is_internal_staff()) AND (select public.current_tenant_id()) IS NOT NULL AND owner_id = (select auth.uid()::text));