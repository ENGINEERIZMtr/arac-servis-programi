import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, Car, LogOut, Plus, Settings, Bell, ArrowRight } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const Dashboard = ({ onLogout }) => {
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    license_plate: '',
    current_km: 0,
  });

  useEffect(() => {
    fetchVehicles();
    fetchReminders();
    fetchBrands();
  }, []);

  const fetchVehicles = async () => {
    try {
      const response = await axios.get(`${API}/vehicles`);
      setVehicles(response.data);
    } catch (error) {
      toast.error('Araçlar yüklenemedi');
    }
  };

  const fetchReminders = async () => {
    try {
      const response = await axios.get(`${API}/maintenance/reminders`);
      setReminders(response.data);
    } catch (error) {
      console.error('Hatırlatmalar yüklenemedi', error);
    }
  };

  const fetchBrands = async () => {
    try {
      const response = await axios.get(`${API}/vehicles/brands`);
      setBrands(response.data.brands);
    } catch (error) {
      toast.error('Markalar yüklenemedi');
    }
  };

  const fetchModels = async (brand) => {
    try {
      const response = await axios.get(`${API}/vehicles/models/${brand}`);
      setModels(response.data.models);
    } catch (error) {
      toast.error('Modeller yüklenemedi');
    }
  };

  const handleBrandChange = (brand) => {
    setNewVehicle({ ...newVehicle, brand, model: '' });
    fetchModels(brand);
  };

  const handleAddVehicle = async () => {
    if (!newVehicle.brand || !newVehicle.model) {
      toast.error('Marka ve model zorunludur');
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${API}/vehicles`, newVehicle);
      toast.success('Araç başarıyla eklendi');
      setShowAddVehicle(false);
      setNewVehicle({
        brand: '',
        model: '',
        year: new Date().getFullYear(),
        license_plate: '',
        current_km: 0,
      });
      fetchVehicles();
      fetchReminders();
    } catch (error) {
      toast.error('Araç eklenemedi');
    } finally {
      setIsLoading(false);
    }
  };

  const urgentReminders = reminders.filter((r) => r.warning_level === 'urgent');
  const warningReminders = reminders.filter((r) => r.warning_level === 'warning');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" data-testid="dashboard">
      {/* Header */}
      <header className="glass border-b border-slate-700/50 sticky top-0 z-50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <Car className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                Araç Bakım Takip
              </h1>
              <p className="text-sm text-slate-400">{localStorage.getItem('email')}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="text-slate-400 hover:text-white"
            onClick={onLogout}
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Çıkış
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Reminders Section */}
        {(urgentReminders.length > 0 || warningReminders.length > 0) && (
          <div className="mb-8 space-y-4 fade-in">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-orange-500" />
              <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                Bakım Hatırlatmaları
              </h2>
            </div>

            {urgentReminders.map((reminder) => (
              <Alert key={reminder.vehicle_id} className="bg-red-500/10 border-red-500/50" data-testid="urgent-reminder">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <AlertDescription className="text-red-200">
                  <strong>{reminder.vehicle_brand} {reminder.vehicle_model}</strong>
                  {reminder.license_plate && ` (${reminder.license_plate})`} - 
                  Son bakımdan bu yana <strong>{reminder.km_since_last_maintenance} km</strong> geçti.
                  Acil bakım gerekiyor!
                </AlertDescription>
              </Alert>
            ))}

            {warningReminders.map((reminder) => (
              <Alert key={reminder.vehicle_id} className="bg-yellow-500/10 border-yellow-500/50" data-testid="warning-reminder">
                <AlertCircle className="h-4 w-4 text-yellow-500" />
                <AlertDescription className="text-yellow-200">
                  <strong>{reminder.vehicle_brand} {reminder.vehicle_model}</strong>
                  {reminder.license_plate && ` (${reminder.license_plate})`} - 
                  Son bakımdan bu yana <strong>{reminder.km_since_last_maintenance} km</strong> geçti.
                  Yakında bakım gerekecek.
                </AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        {/* Vehicles Section */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
            Araçlarım
          </h2>
          <Button
            onClick={() => setShowAddVehicle(true)}
            className="bg-orange-500 hover:bg-orange-600"
            data-testid="add-vehicle-button"
          >
            <Plus className="w-4 h-4 mr-2" />
            Araç Ekle
          </Button>
        </div>

        {vehicles.length === 0 ? (
          <Card className="glass border-slate-700/50 text-center py-12">
            <CardContent>
              <Car className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Henüz araç eklenmemiş</h3>
              <p className="text-slate-400 mb-6">İlk aracınızı ekleyerek başlayın</p>
              <Button
                onClick={() => setShowAddVehicle(true)}
                className="bg-orange-500 hover:bg-orange-600"
                data-testid="add-first-vehicle-button"
              >
                <Plus className="w-4 h-4 mr-2" />
                Araç Ekle
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vehicles.map((vehicle) => {
              const reminder = reminders.find((r) => r.vehicle_id === vehicle.id);
              return (
                <Card
                  key={vehicle.id}
                  className="card cursor-pointer group"
                  onClick={() => navigate(`/vehicle/${vehicle.id}`)}
                  data-testid="vehicle-card"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-white text-xl mb-1">
                          {vehicle.brand} {vehicle.model}
                        </CardTitle>
                        <CardDescription className="text-slate-400">
                          {vehicle.year && `${vehicle.year} • `}
                          {vehicle.license_plate || 'Plaka yok'}
                        </CardDescription>
                      </div>
                      <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
                        <Car className="w-6 h-6 text-orange-500" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Mevcut KM</span>
                        <span className="text-white font-semibold">
                          {vehicle.current_km.toLocaleString()} km
                        </span>
                      </div>
                      {reminder && (
                        <div className="pt-3 border-t border-slate-700">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-400">Sonraki Bakım</span>
                            <span
                              className={`font-semibold ${
                                reminder.warning_level === 'urgent'
                                  ? 'text-red-400'
                                  : reminder.warning_level === 'warning'
                                  ? 'text-yellow-400'
                                  : 'text-green-400'
                              }`}
                            >
                              {reminder.next_maintenance_km.toLocaleString()} km
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="flex items-center justify-end text-orange-500 text-sm font-medium group-hover:translate-x-1 transition-transform">
                        Detayları Gör
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* Add Vehicle Dialog */}
      <Dialog open={showAddVehicle} onOpenChange={setShowAddVehicle}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle>Yeni Araç Ekle</DialogTitle>
            <DialogDescription className="text-slate-400">
              Araç bilgilerini doldurun
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Marka *</Label>
              <Select value={newVehicle.brand} onValueChange={handleBrandChange}>
                <SelectTrigger className="bg-slate-700/50 border-slate-600" data-testid="brand-select">
                  <SelectValue placeholder="Marka seçin" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {brands.map((brand) => (
                    <SelectItem key={brand} value={brand} data-testid={`brand-option-${brand}`}>
                      {brand}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Model *</Label>
              <Select
                value={newVehicle.model}
                onValueChange={(value) => setNewVehicle({ ...newVehicle, model: value })}
                disabled={!newVehicle.brand}
              >
                <SelectTrigger className="bg-slate-700/50 border-slate-600" data-testid="model-select">
                  <SelectValue placeholder="Model seçin" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {models.map((model) => (
                    <SelectItem key={model} value={model}>
                      {model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Yıl (Opsiyonel)</Label>
              <Input
                type="number"
                value={newVehicle.year}
                onChange={(e) => setNewVehicle({ ...newVehicle, year: parseInt(e.target.value) })}
                className="bg-slate-700/50 border-slate-600"
                min="1900"
                max={new Date().getFullYear() + 1}
                data-testid="year-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Plaka (Opsiyonel)</Label>
              <Input
                type="text"
                value={newVehicle.license_plate}
                onChange={(e) => setNewVehicle({ ...newVehicle, license_plate: e.target.value })}
                className="bg-slate-700/50 border-slate-600"
                placeholder="34 ABC 123"
                data-testid="license-plate-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Mevcut Kilometre</Label>
              <Input
                type="number"
                value={newVehicle.current_km}
                onChange={(e) => setNewVehicle({ ...newVehicle, current_km: parseInt(e.target.value) })}
                className="bg-slate-700/50 border-slate-600"
                min="0"
                data-testid="current-km-input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setShowAddVehicle(false)}
              className="text-slate-400"
              data-testid="cancel-add-vehicle-button"
            >
              İptal
            </Button>
            <Button
              onClick={handleAddVehicle}
              className="bg-orange-500 hover:bg-orange-600"
              disabled={isLoading}
              data-testid="submit-add-vehicle-button"
            >
              {isLoading ? 'Ekleniyor...' : 'Ekle'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;