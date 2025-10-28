import { useState } from 'react';
import axios from 'axios';
import { API } from '@/App';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Car, Lock, Mail } from 'lucide-react';

const AuthPage = ({ onLogin }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.target);
    const email = formData.get('email');
    const password = formData.get('password');

    try {
      const response = await axios.post(`${API}/auth/login`, { email, password });
      toast.success('Giriş başarılı!');
      onLogin(response.data.token, response.data.email);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Giriş başarısız');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.target);
    const email = formData.get('email');
    const password = formData.get('password');
    const confirmPassword = formData.get('confirmPassword');

    if (password !== confirmPassword) {
      toast.error('Şifreler eşleşmiyor');
      setIsLoading(false);
      return;
    }

    try {
      const response = await axios.post(`${API}/auth/register`, { email, password });
      toast.success('Kayıt başarılı!');
      onLogin(response.data.token, response.data.email);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Kayıt başarısız');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await axios.post(`${API}/auth/forgot-password`, { email: resetEmail });
      toast.success(response.data.message);
      if (response.data.reset_code) {
        toast.info(`Sıfırlama Kodu: ${response.data.reset_code}`);
      }
      setShowResetForm(true);
    } catch (error) {
      toast.error('Bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.target);
    const resetCode = formData.get('resetCode');
    const newPassword = formData.get('newPassword');
    const confirmPassword = formData.get('confirmPassword');

    if (newPassword !== confirmPassword) {
      toast.error('Şifreler eşleşmiyor');
      setIsLoading(false);
      return;
    }

    try {
      await axios.post(`${API}/auth/reset-password`, {
        email: resetEmail,
        reset_code: resetCode,
        new_password: newPassword,
      });
      toast.success('Şifre başarıyla değiştirildi');
      setShowForgotPassword(false);
      setShowResetForm(false);
      setResetEmail('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Şifre sıfırlama başarısız');
    } finally {
      setIsLoading(false);
    }
  };

  if (showForgotPassword) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="w-full max-w-md fade-in">
          <Card className="glass border-slate-700/50">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center mb-4">
                <Lock className="w-8 h-8 text-orange-500" />
              </div>
              <CardTitle className="text-2xl text-white">Şifremi Unuttum</CardTitle>
              <CardDescription className="text-slate-400">
                {showResetForm ? 'Yeni şifrenizi girin' : 'Email adresinizi girin'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!showResetForm ? (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="resetEmail" className="text-slate-300">Email</Label>
                    <Input
                      id="resetEmail"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="ornek@email.com"
                      required
                      className="bg-slate-800/50 border-slate-600 text-white"
                      data-testid="forgot-password-email-input"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-orange-500 hover:bg-orange-600"
                    disabled={isLoading}
                    data-testid="send-reset-code-button"
                  >
                    {isLoading ? 'Gönderiliyor...' : 'Sıfırlama Kodu Gönder'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full text-slate-400 hover:text-white"
                    onClick={() => {
                      setShowForgotPassword(false);
                      setShowResetForm(false);
                      setResetEmail('');
                    }}
                    data-testid="back-to-login-button"
                  >
                    Giriş sayfasına dön
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="resetCode" className="text-slate-300">Sıfırlama Kodu</Label>
                    <Input
                      id="resetCode"
                      name="resetCode"
                      type="text"
                      placeholder="Kodu buraya girin"
                      required
                      className="bg-slate-800/50 border-slate-600 text-white"
                      data-testid="reset-code-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="newPassword" className="text-slate-300">Yeni Şifre</Label>
                    <Input
                      id="newPassword"
                      name="newPassword"
                      type="password"
                      required
                      className="bg-slate-800/50 border-slate-600 text-white"
                      data-testid="new-password-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="text-slate-300">Şifre Tekrar</Label>
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      required
                      className="bg-slate-800/50 border-slate-600 text-white"
                      data-testid="confirm-new-password-input"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-orange-500 hover:bg-orange-600"
                    disabled={isLoading}
                    data-testid="reset-password-submit-button"
                  >
                    {isLoading ? 'Değiştiriliyor...' : 'Şifreyi Değiştir'}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="w-full max-w-md fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-orange-500/20 rounded-full mb-4">
            <Car className="w-12 h-12 text-orange-500" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>Araç Bakım Takip</h1>
          <p className="text-slate-400">Araçlarınızı profesyonelce yönetin</p>
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-slate-800/50">
            <TabsTrigger value="login" className="data-[state=active]:bg-orange-500" data-testid="login-tab">Giriş Yap</TabsTrigger>
            <TabsTrigger value="register" className="data-[state=active]:bg-orange-500" data-testid="register-tab">Kayıt Ol</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <Card className="glass border-slate-700/50">
              <CardHeader>
                <CardTitle className="text-white">Giriş Yap</CardTitle>
                <CardDescription className="text-slate-400">Hesabınıza giriş yapın</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email" className="text-slate-300">Email</Label>
                    <Input
                      id="login-email"
                      name="email"
                      type="email"
                      placeholder="ornek@email.com"
                      required
                      className="bg-slate-800/50 border-slate-600 text-white"
                      data-testid="login-email-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password" className="text-slate-300">Şifre</Label>
                    <Input
                      id="login-password"
                      name="password"
                      type="password"
                      required
                      className="bg-slate-800/50 border-slate-600 text-white"
                      data-testid="login-password-input"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-orange-500 hover:bg-orange-600"
                    disabled={isLoading}
                    data-testid="login-submit-button"
                  >
                    {isLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                  </Button>
                  <Button
                    type="button"
                    variant="link"
                    className="w-full text-orange-400 hover:text-orange-300"
                    onClick={() => setShowForgotPassword(true)}
                    data-testid="forgot-password-link"
                  >
                    Şifremi Unuttum
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="register">
            <Card className="glass border-slate-700/50">
              <CardHeader>
                <CardTitle className="text-white">Kayıt Ol</CardTitle>
                <CardDescription className="text-slate-400">Yeni hesap oluşturun</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-email" className="text-slate-300">Email</Label>
                    <Input
                      id="register-email"
                      name="email"
                      type="email"
                      placeholder="ornek@email.com"
                      required
                      className="bg-slate-800/50 border-slate-600 text-white"
                      data-testid="register-email-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-password" className="text-slate-300">Şifre</Label>
                    <Input
                      id="register-password"
                      name="password"
                      type="password"
                      required
                      className="bg-slate-800/50 border-slate-600 text-white"
                      data-testid="register-password-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-confirm" className="text-slate-300">Şifre Tekrar</Label>
                    <Input
                      id="register-confirm"
                      name="confirmPassword"
                      type="password"
                      required
                      className="bg-slate-800/50 border-slate-600 text-white"
                      data-testid="register-confirm-password-input"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-orange-500 hover:bg-orange-600"
                    disabled={isLoading}
                    data-testid="register-submit-button"
                  >
                    {isLoading ? 'Kayıt yapılıyor...' : 'Kayıt Ol'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AuthPage;