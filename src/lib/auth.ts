import { uploadAvatar } from '@/lib/avatar';
import { supabase } from '@/lib/supabase';
import type {
  ForgotPasswordFormData,
  LoginFormData,
  OptionalProfileFormData,
  SignUpFormData,
} from '@/lib/validation/auth';

export class AuthError extends Error {}

/**
 * Creates a new auth user and a matching profile row.
 * Checks username availability first since Supabase Auth itself has no concept
 * of usernames — uniqueness is enforced at the `profiles` table level.
 */
export async function signUp(data: SignUpFormData) {
  const { data: isTaken, error: lookupError } = await supabase.rpc('is_username_taken', {
    check_username: data.username,
  });

  if (lookupError) {
    throw new AuthError('Could not verify username availability. Please try again.');
  }
  if (isTaken) {
    throw new AuthError('That username is already taken.');
  }

  const { data: authData, error: signUpError } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
  });

  if (signUpError) {
    throw new AuthError(signUpError.message);
  }
  if (!authData.user) {
    throw new AuthError('Sign up failed. Please try again.');
  }

  const { error: profileError } = await supabase.from('profiles').insert({
    id: authData.user.id,
    username: data.username,
    full_name: data.fullName,
  });

  if (profileError) {
    // The auth user now exists without a profile. We can't delete auth.users
    // from the client (no admin rights here), so surface this clearly —
    // most likely cause is the username being taken in a last-moment race.
    throw new AuthError('Account created, but profile setup failed: ' + profileError.message);
  }

  return authData;
}

/**
 * Logs in with a username + password. Since Supabase Auth only understands
 * email + password, this first resolves the username to its matching email
 * via the get_email_for_username Postgres function, then signs in with that.
 */
export async function login(data: LoginFormData) {
  const { data: email, error: lookupError } = await supabase.rpc('get_email_for_username', {
    lookup_username: data.username,
  });

  if (lookupError || !email) {
    throw new AuthError('Incorrect username or password.');
  }

  const { data: session, error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: data.password,
  });

  if (signInError) {
    throw new AuthError('Incorrect username or password.');
  }

  return session;
}

export async function logout() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new AuthError(error.message);
  }
}

export async function sendPasswordReset(data: ForgotPasswordFormData) {
  const { error } = await supabase.auth.resetPasswordForEmail(data.email);
  if (error) {
    throw new AuthError(error.message);
  }
}

/**
 * Saves Step 2 (optional) signup details onto an already-created profile.
 * Called after signUp() has already succeeded — this never creates an
 * account, only updates one that exists.
 *
 * `avatarAction` has three meaningful states:
 *   - undefined / null-as-"no change": avatar_url is left untouched
 *   - a local file URI: uploaded to Storage, the resulting public URL is saved
 *   - the literal string 'REMOVE': avatar_url is explicitly cleared to null
 */
export async function saveOptionalProfileDetails(
  userId: string,
  data: OptionalProfileFormData,
  avatarAction?: string | null
) {
  let avatarUrl: string | null | undefined;

  if (avatarAction === 'REMOVE') {
    avatarUrl = null;
  } else if (avatarAction) {
    avatarUrl = await uploadAvatar(userId, avatarAction);
  }

  const updates: Record<string, string | null> = {
    dominant_hand: data.dominantHand ?? null,
    racket_type: data.racketType ?? null,
    racket_name: data.racketType === 'readymade' ? data.racketName?.trim() || null : null,
    blade_name: data.racketType === 'custom' ? data.bladeName?.trim() || null : null,
    rubber_red_name: data.racketType === 'custom' ? data.rubberRedName?.trim() || null : null,
    rubber_black_name: data.racketType === 'custom' ? data.rubberBlackName?.trim() || null : null,
  };

  if (avatarUrl !== undefined) {
    updates.avatar_url = avatarUrl;
  }

  const { error } = await supabase.from('profiles').update(updates).eq('id', userId);

  if (error) {
    throw new AuthError('Could not save your profile details: ' + error.message);
  }
}
