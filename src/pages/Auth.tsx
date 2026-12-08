import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import { getFriendlyError } from '@/lib/friendly-errors';
import merchantHausLogo from '@/assets/merchanthaus-logo.png';
import { isEmailAllowed } from '@/types/opportunity';
import { safeNext } from '@/lib/nextPath';
import ForcePasswordChange from '@/components/ForcePasswordChange';

const credSchema = z.object({
  email: z.string().trim().email({ message: 'Enter a valid email' }).max(255),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }).max(72),
});

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Set by ProtectedRoute when a signed-out user follows a deep link.
  const nextPath = safeNext(searchParams.get('next'));
  const { user, signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword, mustChangePassword, userRole } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    if (hashParams.get('type') === 'recovery') setIsRecoveryMode(true);
  }, []);




  useEffect(() => {
    if (user && !isRecoveryMode && !mustChangePassword) {
      if (nextPath && (userRole === 'internal' || isEmailAllowed(user.email))) {
        navigate(nextPath, { replace: true });
      } else if (userRole === 'internal' || isEmailAllowed(user.email)) {
        navigate('/', { replace: true });
      } else if (userRole === 'referrer') {
        navigate('/affiliate', { replace: true });
      }
    }
  }, [user, navigate, isRecoveryMode, mustChangePassword, userRole, nextPath]);

  const validate = () => {
    const parsed = credSchema.safeParse({ email, password });
    if (!parsed.success) {
      toast({ title: 'Validation Error', description: parsed.error.issues[0].message, variant: 'destructive' });
      return false;
    }
    return true;
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      await signInWithGoogle(nextPath ?? undefined);
    } catch {
      toast({ title: 'Error', description: 'Failed to sign in with Google.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsLoading(true);
    try {
      if (mode === 'signup') {
        const { error } = await signUpWithEmail(email, password);
        if (error) throw error;
        toast({ title: 'Account Created', description: 'You can now sign in with your credentials.' });
      } else {
        const { error } = await signInWithEmail(email, password);
        if (error) throw error;
      }
    } catch (err: any) {
      toast({
        title: mode === 'signup' ? 'Sign Up Failed' : 'Sign In Failed',
        description: getFriendlyError(err),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    try {
      credSchema.shape.email.parse(email);
    } catch (err: any) {
      toast({ title: 'Validation Error', description: err.issues?.[0]?.message ?? 'Enter a valid email', variant: 'destructive' });
      return;
    }
    setIsResetting(true);
    const { error } = await resetPassword(email);
    setIsResetting(false);
    if (error) {
      toast({ title: 'Password Reset Failed', description: getFriendlyError(error), variant: 'destructive' });
    } else {
      toast({ title: 'Check your email', description: 'We sent a password reset link to your inbox.' });
    }
  };

  if (isRecoveryMode || mustChangePassword) return <ForcePasswordChange />;

  return (
    <main
      className="auth-page min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden"
    >
      <style>{`
        @keyframes auth-sweep {
          0%   { transform: translateX(-110%); opacity: 0; }
          10%  { opacity: 1; }
          50%  { opacity: 1; }
          90%  { opacity: 1; }
          100% { transform: translateX(110%); opacity: 0; }
        }
        @keyframes auth-drift-a { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(12vw,8vh) scale(1.15); } }
        @keyframes auth-drift-b { 0%,100% { transform: translate(0,0) scale(1.1); } 50% { transform: translate(-10vw,-6vh) scale(0.95); } }
        @keyframes auth-drift-c { 0%,100% { transform: translate(0,0); opacity: .5; } 50% { transform: translate(6vw,-10vh); opacity: .85; } }
        @keyframes auth-grid-pan { to { background-position: 48px 48px; } }
        @media (prefers-reduced-motion: reduce) { .auth-flair * { animation: none !important; } }
      `}</style>

      {/* Ambient flair: drifting brand glows over a slowly panning grid */}
      <div aria-hidden className="auth-flair pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.17]" style={{ backgroundImage: 'linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)', backgroundSize: '48px 48px', maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 78%)', WebkitMaskImage: 'radial-gradient(ellipse at center, black 35%, transparent 78%)', animation: 'auth-grid-pan 6s linear infinite' }} />
        <div className="absolute -top-[15%] -left-[10%] h-[58vmax] w-[58vmax] rounded-full blur-3xl opacity-90" style={{ background: 'radial-gradient(circle, hsl(var(--primary) / 0.7), transparent 66%)', animation: 'auth-drift-a 18s ease-in-out infinite' }} />
        <div className="absolute -bottom-[20%] -right-[10%] h-[54vmax] w-[54vmax] rounded-full blur-3xl opacity-85" style={{ background: 'radial-gradient(circle, hsl(var(--accent) / 0.75), transparent 66%)', animation: 'auth-drift-b 22s ease-in-out infinite' }} />
        <div className="absolute top-[35%] left-[40%] h-[34vmax] w-[34vmax] rounded-full blur-3xl opacity-80" style={{ background: 'radial-gradient(circle, hsl(var(--primary) / 0.45), transparent 70%)', animation: 'auth-drift-c 14s ease-in-out infinite' }} />
        <div className="absolute top-[8%] right-[18%] h-[26vmax] w-[26vmax] rounded-full blur-3xl opacity-70" style={{ background: 'radial-gradient(circle, hsl(var(--accent) / 0.4), transparent 70%)', animation: 'auth-drift-c 26s ease-in-out infinite reverse' }} />
      </div>

      {/* Animated rainbow sweep — matches Daily Spread exactly */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -inset-x-1/4"
        style={{
          background:
            'linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.9) 8%, rgba(255,210,140,0.85) 22%, rgba(255,120,180,0.8) 38%, rgba(140,90,255,0.8) 52%, rgba(80,180,255,0.85) 66%, rgba(120,255,200,0.8) 78%, rgba(255,255,255,0.9) 92%, rgba(255,255,255,0) 100%)',
          filter: 'blur(40px) saturate(1.1)',
          mixBlendMode: 'screen',
          animation: 'auth-sweep 2.6s cubic-bezier(0.22, 1, 0.36, 1) 1 forwards',
        }}
      />

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-foreground">
            The Ops-Terminal
          </h1>
          <p className="mt-2 text-sm uppercase tracking-[0.25em] text-muted-foreground">
            by Merchanthaus.io
          </p>
          <p className="mt-3 text-base text-muted-foreground">
            Sign in or create an account to continue.
          </p>
        </div>

        <Tabs value={mode} onValueChange={(v) => setMode(v as 'signin' | 'signup')}>
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="signin">Sign in</TabsTrigger>
            <TabsTrigger value="signup">Register</TabsTrigger>
          </TabsList>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <fieldset disabled={isLoading} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="!text-sm !font-semibold !tracking-normal !normal-case text-foreground">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 bg-background border border-input rounded-md px-3 text-foreground placeholder:text-muted-foreground shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-ring font-normal"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="!text-sm !font-semibold !tracking-normal !normal-case text-foreground">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 bg-background border border-input rounded-md px-3 pr-10 text-foreground placeholder:text-muted-foreground shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-ring font-normal"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">Minimum 6 characters.</p>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={handlePasswordReset}
                      disabled={isResetting}
                      className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline disabled:opacity-50"
                    >
                      {isResetting ? 'Sending…' : 'Forgot password?'}
                    </button>
                  )}
                </div>
              </div>
              <TabsContent value="signin" className="m-0">
                <Button type="submit" className="w-full h-11 disabled:opacity-60" disabled={isLoading}>
                  {isLoading ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Signing in…</>) : 'Sign in'}
                </Button>
              </TabsContent>
              <TabsContent value="signup" className="m-0">
                <Button type="submit" className="w-full h-11 disabled:opacity-60" disabled={isLoading}>
                  {isLoading ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating account…</>) : 'Create account'}
                </Button>
              </TabsContent>
            </fieldset>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center">
              <span className="px-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground bg-background">or</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full h-11 bg-background text-foreground border-2 border-border hover:bg-accent hover:text-accent-foreground disabled:opacity-60"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
          >
            <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continue with Google
          </Button>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Referral partner?{' '}
            <Link to="/affiliate" className="font-medium text-foreground underline underline-offset-4">
              Open your partner dashboard
            </Link>{' '}
            or{' '}
            <Link to="/affiliate/signup" className="font-medium text-foreground underline underline-offset-4">
              become a partner
            </Link>
            .
          </p>
        </Tabs>
      </div>


    </main>
  );
};

export default Auth;
