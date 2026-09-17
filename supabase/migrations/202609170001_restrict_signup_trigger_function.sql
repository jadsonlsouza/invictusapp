-- The signup trigger executes as its owner; it must not be exposed as an RPC.
revoke all on function public.handle_new_user() from public, anon, authenticated;
