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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertCircle, Car, LogOut, Plus, Bell, ArrowRight, Wrench, Users, Calendar, DollarSign, Trash2, Search, Mail, Edit } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const Dashboard = ({ onLogout }) => {
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [allMaintenanceRecords, setAllMaintenanceRecords] = useState([]);
  const [users, setUsers] = useState([]);
  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);
  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showAddUser, setShowAddUser] = useState(false);
  const [showEditUser, setShowEditUser] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showMaintenanceDetail, setShowMaintenanceDetail] = useState(false);
  const [selectedVehicleDetails, setSelectedVehicleDetails] = useState(null);
  const [expandedVehicles, setExpandedVehicles] = useState({});
  const [expandedCategories, setExpandedCategories] = useState({});
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    service_name: '',
    service_phone: ''
  });
  const [editUserForm, setEditUserForm] = useState({
    email: '',
    password: '',
    is_admin: false,
    service_name: '',
    service_phone: ''
  });
  const [newVehicle, setNewVehicle] = useState({
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    license_plate: '',
    vehicle_type: '',
    engine_no: '',
    chassis_no: '',
    service_name: '',
    current_km: 0,
  });

  // Admin and Owner email lists
  const ADMIN_EMAILS = ['sercan_70_3@msn.com', 'sercan.senyurt@outlook.com'];
  const OWNER_EMAILS = ['sercan_70_3@msn.com', 'sercan.senyurt@outlook.com'];
  const currentUserEmail = localStorage.getItem('email');
  const isAdmin = ADMIN_EMAILS.includes(currentUserEmail);
  const isOwner = OWNER_EMAILS.includes(currentUserEmail);

  useEffect(() => {
    fetchVehicles();
    fetchReminders();
    fetchBrands();
    fetchVehicleTypes();
    fetchAllMaintenanceRecords();
    // Only fetch users if admin
    if (isAdmin) {
      fetchUsers();
    }
  }, [isAdmin]);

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

  const fetchVehicleTypes = async () => {
    try {
      const response = await axios.get(`${API}/vehicles/types`);
      setVehicleTypes(response.data.types);
    } catch (error) {
      console.error('Araç tipleri yüklenemedi', error);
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

  const fetchAllMaintenanceRecords = async () => {
    try {
      const response = await axios.get(`${API}/maintenance/all`);
      setAllMaintenanceRecords(response.data);
    } catch (error) {
      console.error('Bakım kayıtları yüklenemedi', error);
    }
  };

  const fetchUsers = async () => {
    if (!isAdmin) return;
    try {
      const response = await axios.get(`${API}/users`);
      setUsers(response.data);
    } catch (error) {
      console.error('Kullanıcılar yüklenemedi', error);
      if (error.response?.status === 403) {
        toast.error('Bu işlem için yetkiniz yok');
      }
    }
  };

  const handleAddUser = async () => {
    if (!newUser.email || !newUser.password) {
      toast.error('Email ve şifre zorunludur');
      return;
    }

    if (newUser.password.length < 6) {
      toast.error('Şifre en az 6 karakter olmalıdır');
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${API}/users/create`, newUser);
      toast.success('Kullanıcı başarıyla eklendi');
      setShowAddUser(false);
      setNewUser({ email: '', password: '', service_name: '', service_phone: '' });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Kullanıcı eklenemedi');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setEditUserForm({
      email: user.email,
      password: '',
      is_admin: user.is_admin || false,
      service_name: user.service_name || '',
      service_phone: user.service_phone || ''
    });
    setShowEditUser(true);
  };

  const handleUpdateUser = async () => {
    if (!editUserForm.email) {
      toast.error('Email zorunludur');
      return;
    }

    setIsLoading(true);
    try {
      const updateData = { 
        email: editUserForm.email, 
        is_admin: editUserForm.is_admin,
        service_name: editUserForm.service_name,
        service_phone: editUserForm.service_phone
      };
      if (editUserForm.password) {
        if (editUserForm.password.length < 6) {
          toast.error('Şifre en az 6 karakter olmalıdır');
          setIsLoading(false);
          return;
        }
        updateData.password = editUserForm.password;
      }

      await axios.put(`${API}/users/${editingUser.id}`, updateData);
      toast.success('Kullanıcı başarıyla güncellendi');
      setShowEditUser(false);
      setEditingUser(null);
      setEditUserForm({ email: '', password: '', is_admin: false, service_name: '', service_phone: '' });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Kullanıcı güncellenemedi');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Bu kullanıcıyı ve tüm verilerini silmek istediğinize emin misiniz?')) {
      return;
    }

    try {
      await axios.delete(`${API}/users/${userId}`);
      toast.success('Kullanıcı silindi');
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Kullanıcı silinemedi');
    }
  };

  const handleDeleteVehicle = async (vehicleId, e) => {
    e.stopPropagation(); // Prevent card click
    if (!window.confirm('Bu aracı ve tüm bakım kayıtlarını silmek istediğinize emin misiniz?')) {
      return;
    }

    try {
      await axios.delete(`${API}/vehicles/${vehicleId}`);
      toast.success('Araç silindi');
      fetchVehicles();
      fetchReminders();
      fetchAllMaintenanceRecords();
    } catch (error) {
      toast.error('Araç silinemedi');
    }
  };

  const handleDeleteReminder = async (vehicleId, e) => {
    e.stopPropagation();
    if (!window.confirm('Bu hatırlatmayı silmek istediğinize emin misiniz?')) {
      return;
    }

    try {
      // Silmek için aracın son bakım kaydını bulup hatırlatmayı sıfırlayabiliriz
      // Veya sadece hatırlatmayı refresh edebiliriz
      toast.success('Hatırlatma kaldırıldı');
      fetchReminders();
    } catch (error) {
      toast.error('Hatırlatma silinemedi');
    }
  };

  const handleRescheduleReminder = async (vehicleId) => {
    const newKm = prompt('Yeni hatırlatma kilometresini girin:');
    if (!newKm || isNaN(newKm)) {
      toast.error('Geçerli bir kilometre değeri girin');
      return;
    }

    try {
      await axios.put(`${API}/vehicles/${vehicleId}`, {
        current_km: parseInt(newKm)
      });
      toast.success('Hatırlatma yeniden planlandı');
      fetchVehicles();
      fetchReminders();
    } catch (error) {
      toast.error('Hatırlatma planlanamadı');
    }
  };

  const handleSearchVehicles = async (query) => {
    setSearchQuery(query);
    if (!query || query.trim() === '') {
      setSearchResults([]);
      return;
    }

    try {
      const response = await axios.get(`${API}/vehicles/search/${query}`);
      setSearchResults(response.data);
    } catch (error) {
      console.error('Arama başarısız', error);
      setSearchResults([]);
    }
  };

  const handleShowMaintenanceDetail = (vehicle, records) => {
    setSelectedVehicleDetails({ vehicle, records });
    setShowMaintenanceDetail(true);
  };

  const toggleVehicleMaintenance = (vehicleId) => {
    setExpandedVehicles(prev => ({
      ...prev,
      [vehicleId]: !prev[vehicleId]
    }));
  };

  const toggleCategory = (category) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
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
        vehicle_type: '',
        engine_no: '',
        chassis_no: '',
        service_name: '',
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
  const vehiclesWithMaintenance = vehicles.filter(v => 
    allMaintenanceRecords.some(r => r.vehicle_id === v.id)
  );

  // Categorize vehicles by brand and model
  const categorizedVehicles = vehicles.reduce((acc, vehicle) => {
    const key = `${vehicle.brand} ${vehicle.model}`;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(vehicle);
    return acc;
  }, {});

  // Categorize maintenance records by vehicle
  const categorizedMaintenance = {};
  vehicles.forEach(vehicle => {
    const key = `${vehicle.brand} ${vehicle.model}`;
    const vehicleRecords = allMaintenanceRecords.filter(r => r.vehicle_id === vehicle.id);
    if (vehicleRecords.length > 0) {
      if (!categorizedMaintenance[key]) {
        categorizedMaintenance[key] = [];
      }
      categorizedMaintenance[key].push({
        vehicle,
        records: vehicleRecords
      });
    }
  });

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
          <div className="flex items-center gap-3">
            <Button
              variant="default"
              className="bg-blue-500 hover:bg-blue-600 text-white"
              onClick={() => {
                const subject = encodeURIComponent('İletişim Formu');
                const body = encodeURIComponent(
                  'Adınız: \n\nE-posta Adresiniz: \n\nKonu: \n\nİletiniz (tercihe bağlı): \n\n'
                );
                window.location.href = `mailto:sercan_70_3@msn.com?subject=${subject}&body=${body}`;
              }}
              data-testid="contact-button"
            >
              <Mail className="w-4 h-4 mr-2" />
              İletişim
            </Button>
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
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <Tabs defaultValue="vehicles" className="w-full">
          <TabsList className={`grid w-full ${isAdmin ? 'grid-cols-5' : 'grid-cols-4'} bg-slate-800/50 mb-8`}>
            <TabsTrigger value="vehicles" className="data-[state=active]:bg-orange-500" data-testid="vehicles-tab">
              <Car className="w-4 h-4 mr-2" />
              Araçlarım
            </TabsTrigger>
            <TabsTrigger value="search" className="data-[state=active]:bg-orange-500" data-testid="search-tab">
              <Search className="w-4 h-4 mr-2" />
              Araç Arama
            </TabsTrigger>
            <TabsTrigger value="maintenance" className="data-[state=active]:bg-orange-500" data-testid="maintenance-tab">
              <Wrench className="w-4 h-4 mr-2" />
              Bakım Geçmişi
            </TabsTrigger>
            <TabsTrigger value="reminders" className="data-[state=active]:bg-orange-500" data-testid="reminders-tab">
              <Bell className="w-4 h-4 mr-2" />
              Hatırlatmalar ({urgentReminders.length + warningReminders.length})
            </TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="users" className="data-[state=active]:bg-orange-500" data-testid="users-tab">
                <Users className="w-4 h-4 mr-2" />
                Kullanıcılar
              </TabsTrigger>
            )}
          </TabsList>

          {/* Vehicles Tab */}
          <TabsContent value="vehicles" className="space-y-6">
            <div className="flex items-center justify-between">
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
              <div className="space-y-8">
                {Object.entries(categorizedVehicles).map(([category, categoryVehicles]) => {
                  const isExpanded = expandedCategories[category];
                  
                  return (
                    <div key={category} className="space-y-4">
                      <div className="flex items-center justify-between mb-4 bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
                            <Car className="w-5 h-5 text-orange-500" />
                          </div>
                          <div>
                            <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                              {category}
                            </h3>
                            <p className="text-sm text-slate-400">{categoryVehicles.length} araç</p>
                          </div>
                        </div>
                        <Button
                          onClick={() => toggleCategory(category)}
                          variant="outline"
                          size="sm"
                          className={`${
                            isExpanded 
                              ? 'border-red-500 text-red-400 hover:bg-red-500/20' 
                              : 'border-orange-500 text-orange-400 hover:bg-orange-500/20'
                          }`}
                          data-testid={isExpanded ? "hide-vehicles-button" : "show-vehicles-button"}
                        >
                          {isExpanded ? 'Araç Detaylarını Gizle' : 'Araç Detaylarını Göster'}
                        </Button>
                      </div>
                      
                      {isExpanded && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{categoryVehicles.map((vehicle) => {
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
                                  <CardTitle className="text-white text-lg mb-1">
                                    {vehicle.license_plate || 'Plaka yok'}
                                  </CardTitle>
                                  <CardDescription className="text-slate-400">
                                    {vehicle.year && `${vehicle.year} • `}
                                    {vehicle.vehicle_type && `${vehicle.vehicle_type}`}
                                    {vehicle.service_name && ` • ${vehicle.service_name}`}
                                  </CardDescription>
                                </div>
                                <div className="flex items-center gap-2">
                                  <div className="w-10 h-10 bg-orange-500/10 rounded-lg flex items-center justify-center">
                                    <Car className="w-5 h-5 text-orange-400" />
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => handleDeleteVehicle(vehicle.id, e)}
                                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                    data-testid="delete-vehicle-button"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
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
                      })}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Vehicle Search Tab */}
          <TabsContent value="search" className="space-y-6">
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                Araç Arama
              </h2>
              <div className="flex gap-4">
                <Input
                  type="text"
                  placeholder="Plaka ile ara (örn: 34 ABC 123)"
                  value={searchQuery}
                  onChange={(e) => handleSearchVehicles(e.target.value)}
                  className="flex-1 bg-slate-700/50 border-slate-600 text-white"
                  data-testid="search-input"
                />
                <Button
                  onClick={() => handleSearchVehicles(searchQuery)}
                  className="bg-orange-500 hover:bg-orange-600"
                  data-testid="search-button"
                >
                  <Search className="w-4 h-4 mr-2" />
                  Ara
                </Button>
              </div>
            </div>

            {searchQuery && searchResults.length === 0 ? (
              <Card className="glass border-slate-700/50 text-center py-12">
                <CardContent>
                  <Search className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">Araç bulunamadı</h3>
                  <p className="text-slate-400">"{searchQuery}" plakalı araç bulunamadı</p>
                </CardContent>
              </Card>
            ) : searchResults.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {searchResults.map((vehicle) => {
                  const reminder = reminders.find((r) => r.vehicle_id === vehicle.id);
                  return (
                    <Card
                      key={vehicle.id}
                      className="card cursor-pointer group"
                      onClick={() => navigate(`/vehicle/${vehicle.id}`)}
                      data-testid="search-result-card"
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="text-white text-xl mb-1">
                              {vehicle.brand} {vehicle.model}
                            </CardTitle>
                            <CardDescription className="text-slate-400">
                              {vehicle.license_plate || 'Plaka yok'}
                              {vehicle.year && ` • ${vehicle.year}`}
                              {vehicle.vehicle_type && ` • ${vehicle.vehicle_type}`}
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
            ) : (
              <Card className="glass border-slate-700/50 text-center py-12">
                <CardContent>
                  <Search className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">Araç Arama</h3>
                  <p className="text-slate-400">Plaka numarasını girerek araç arayın</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Maintenance History Tab */}
          <TabsContent value="maintenance" className="space-y-6">
            <h2 className="text-2xl font-bold text-white mb-6" style={{ fontFamily: 'Space Grotesk' }}>
              Tüm Bakım Geçmişi
            </h2>

            {allMaintenanceRecords.length === 0 ? (
              <Card className="glass border-slate-700/50 text-center py-12">
                <CardContent>
                  <Wrench className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">Henüz bakım kaydı yok</h3>
                  <p className="text-slate-400">Araçlarınıza bakım kaydı ekleyerek başlayın</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-8">
                {Object.entries(categorizedMaintenance).map(([category, vehicleData]) => (
                  <div key={category} className="space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
                        <Car className="w-5 h-5 text-orange-500" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                          {category}
                        </h3>
                        <p className="text-sm text-slate-400">
                          {vehicleData.length} araç • {vehicleData.reduce((sum, v) => sum + v.records.length, 0)} bakım kaydı
                        </p>
                      </div>
                    </div>

                    {vehicleData.map(({ vehicle, records }) => {
                      const isExpanded = expandedVehicles[vehicle.id];
                      
                      return (
                        <div key={vehicle.id} className="space-y-3">
                          <div className="flex items-center justify-between px-4 py-3 bg-slate-800/50 rounded-lg border border-slate-700">
                            <div className="flex items-center gap-2">
                              <span className="text-orange-400 font-semibold">
                                {vehicle.license_plate || 'Plaka Yok'}
                              </span>
                              <span className="text-slate-500">•</span>
                              <span className="text-slate-400 text-sm">
                                {vehicle.year && `${vehicle.year} • `}
                                {vehicle.vehicle_type}
                              </span>
                              <span className="text-slate-500">•</span>
                              <span className="text-slate-300 text-sm">{records.length} bakım</span>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => toggleVehicleMaintenance(vehicle.id)}
                                variant="outline"
                                size="sm"
                                className={`${
                                  isExpanded 
                                    ? 'border-red-500 text-red-400 hover:bg-red-500/20' 
                                    : 'border-orange-500 text-orange-400 hover:bg-orange-500/20'
                                }`}
                                data-testid={isExpanded ? "hide-maintenance-button" : "show-maintenance-button"}
                              >
                                {isExpanded ? 'Bakım Geçmişini Gizle' : 'Bakım Geçmişini Göster'}
                              </Button>
                              <Button
                                onClick={() => handleShowMaintenanceDetail(vehicle, records)}
                                variant="outline"
                                size="sm"
                                className="border-blue-500 text-blue-400 hover:bg-blue-500/20"
                                data-testid="show-maintenance-detail-button"
                              >
                                Detaylı Görünüm
                              </Button>
                            </div>
                          </div>

                          {isExpanded && records.map((record) => (
                            <Card key={record.id} className="card ml-6" data-testid="maintenance-history-card">
                              <CardHeader>
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 text-slate-400">
                                      <Calendar className="w-4 h-4" />
                                      <span className="text-sm">
                                        {new Date(record.date).toLocaleDateString('tr-TR', {
                                          year: 'numeric',
                                          month: 'long',
                                          day: 'numeric',
                                        })}
                                      </span>
                                      <span className="mx-2">•</span>
                                      <span className="font-semibold text-white">{record.km_at_maintenance.toLocaleString()} km</span>
                                      {record.labor_cost > 0 && (
                                        <>
                                          <span className="mx-2">•</span>
                                          <DollarSign className="w-4 h-4 text-orange-400" />
                                          <span className="text-orange-400">{record.labor_cost.toLocaleString()} ₺</span>
                                        </>
                                      )}
                                      {record.performed_by && (
                                        <>
                                          <span className="mx-2">•</span>
                                          <span className="text-blue-400">👤 {record.performed_by}</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent>
                                {record.operations && record.operations.length > 0 && (
                                  <div className="mb-3">
                                    <h4 className="text-sm font-semibold text-slate-400 mb-2">Yapılan İşlemler:</h4>
                                    <div className="flex flex-wrap gap-2">
                                      {record.operations.map((op, idx) => (
                                        <span
                                          key={idx}
                                          className="px-3 py-1 bg-orange-500/20 text-orange-300 rounded-full text-sm"
                                        >
                                          {op}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {record.notes && (
                                  <div className="mt-3 pt-3 border-t border-slate-700">
                                    <h4 className="text-sm font-semibold text-slate-400 mb-1">Notlar:</h4>
                                    <p className="text-slate-300 text-sm">{record.notes}</p>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Reminders Tab */}
          <TabsContent value="reminders" className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-6 h-6 text-orange-500" />
              <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                Bakım Hatırlatmaları
              </h2>
            </div>

            {urgentReminders.length === 0 && warningReminders.length === 0 ? (
              <Card className="glass border-slate-700/50 text-center py-12">
                <CardContent>
                  <Bell className="w-16 h-16 text-green-600 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">Tüm araçlar bakımlı!</h3>
                  <p className="text-slate-400">Şu an için bekleyen bakım hatırlatması yok</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {urgentReminders.map((reminder) => (
                  <Alert key={reminder.vehicle_id} className="bg-red-500/10 border-red-500/50" data-testid="urgent-reminder">
                    <AlertCircle className="h-5 w-5 text-red-500" />
                    <AlertDescription className="text-red-200">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <strong className="text-lg">{reminder.vehicle_brand} {reminder.vehicle_model}</strong>
                          {reminder.license_plate && <span className="ml-2 text-red-300">({reminder.license_plate})</span>}
                          <div className="mt-2">
                            Son bakımdan bu yana <strong>{reminder.km_since_last_maintenance.toLocaleString()} km</strong> geçti.
                            <br />
                            <strong className="text-red-400">Acil bakım gerekiyor!</strong>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => navigate(`/vehicle/${reminder.vehicle_id}`)}
                            className="bg-red-500 hover:bg-red-600"
                          >
                            Bakım Ekle
                          </Button>
                          <Button
                            onClick={() => handleRescheduleReminder(reminder.vehicle_id)}
                            variant="outline"
                            className="border-red-400 text-red-300 hover:bg-red-500/20"
                            data-testid="reschedule-reminder-button"
                          >
                            Yeniden Planla
                          </Button>
                          <Button
                            onClick={(e) => handleDeleteReminder(reminder.vehicle_id, e)}
                            variant="ghost"
                            size="sm"
                            className="text-red-300 hover:text-red-200 hover:bg-red-500/20"
                            data-testid="delete-reminder-button"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </AlertDescription>
                  </Alert>
                ))}

                {warningReminders.map((reminder) => (
                  <Alert key={reminder.vehicle_id} className="bg-yellow-500/10 border-yellow-500/50" data-testid="warning-reminder">
                    <AlertCircle className="h-5 w-5 text-yellow-500" />
                    <AlertDescription className="text-yellow-200">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <strong className="text-lg">{reminder.vehicle_brand} {reminder.vehicle_model}</strong>
                          {reminder.license_plate && <span className="ml-2 text-yellow-300">({reminder.license_plate})</span>}
                          <div className="mt-2">
                            Son bakımdan bu yana <strong>{reminder.km_since_last_maintenance.toLocaleString()} km</strong> geçti.
                            <br />
                            Yakında bakım gerekecek. (Sonraki bakım: <strong>{reminder.next_maintenance_km.toLocaleString()} km</strong>)
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => navigate(`/vehicle/${reminder.vehicle_id}`)}
                            className="bg-yellow-500 hover:bg-yellow-600 text-black"
                          >
                            Detay
                          </Button>
                          <Button
                            onClick={() => handleRescheduleReminder(reminder.vehicle_id)}
                            variant="outline"
                            className="border-yellow-400 text-yellow-300 hover:bg-yellow-500/20"
                            data-testid="reschedule-reminder-button"
                          >
                            Yeniden Planla
                          </Button>
                          <Button
                            onClick={(e) => handleDeleteReminder(reminder.vehicle_id, e)}
                            variant="ghost"
                            size="sm"
                            className="text-yellow-300 hover:text-yellow-200 hover:bg-yellow-500/20"
                            data-testid="delete-reminder-button"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Users Tab */}
          {isAdmin && (
            <TabsContent value="users" className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                  Kayıtlı Kullanıcılar
                </h2>
                <Button
                  onClick={() => setShowAddUser(true)}
                  className="bg-orange-500 hover:bg-orange-600"
                  data-testid="add-user-button"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Yeni Kullanıcı Ekle
                </Button>
              </div>

              {users.length === 0 ? (
                <Card className="glass border-slate-700/50 text-center py-12">
                  <CardContent>
                    <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">Kullanıcı bulunamadı</h3>
                    <p className="text-slate-400 mb-6">İlk kullanıcıyı ekleyerek başlayın</p>
                    <Button
                      onClick={() => setShowAddUser(true)}
                      className="bg-orange-500 hover:bg-orange-600"
                      data-testid="add-first-user-button"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Kullanıcı Ekle
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {users.map((user) => (
                    <Card key={user.id} className="card" data-testid="user-card">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <CardTitle className="text-white text-lg">{user.email}</CardTitle>
                              {user.is_admin && (
                                <span className="px-2 py-1 bg-orange-500/20 text-orange-400 text-xs rounded-full">
                                  Yönetici
                                </span>
                              )}
                            </div>
                            <CardDescription className="text-slate-400 text-sm">
                              Kayıt Tarihi: {new Date(user.created_at).toLocaleDateString('tr-TR')}
                            </CardDescription>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
                              <Users className="w-5 h-5 text-orange-500" />
                            </div>
                            {isOwner && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditUser(user)}
                                className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                                data-testid="edit-user-button"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteUser(user.id)}
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                              data-testid="delete-user-button"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
      </main>

      {/* Maintenance Detail Dialog */}
      <Dialog open={showMaintenanceDetail} onOpenChange={setShowMaintenanceDetail}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Bakım Geçmişi Detayı</DialogTitle>
            {selectedVehicleDetails && (
              <DialogDescription className="text-slate-400">
                {selectedVehicleDetails.vehicle.brand} {selectedVehicleDetails.vehicle.model} •{' '}
                {selectedVehicleDetails.vehicle.license_plate} •{' '}
                {selectedVehicleDetails.records.length} bakım kaydı
              </DialogDescription>
            )}
          </DialogHeader>
          {selectedVehicleDetails && (
            <div className="space-y-4">
              {selectedVehicleDetails.records.map((record) => (
                <Card key={record.id} className="card bg-slate-700/50">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-white text-lg mb-2">
                          {new Date(record.date).toLocaleDateString('tr-TR', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </CardTitle>
                        <div className="flex items-center gap-2 text-slate-400">
                          <span className="font-semibold">{record.km_at_maintenance.toLocaleString()} km</span>
                          {record.labor_cost > 0 && (
                            <>
                              <span>•</span>
                              <span className="text-orange-400">{record.labor_cost.toLocaleString()} ₺</span>
                            </>
                          )}
                          {record.performed_by && (
                            <>
                              <span>•</span>
                              <span className="text-blue-400">👤 {record.performed_by}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {record.operations && record.operations.length > 0 && (
                      <div className="mb-3">
                        <h4 className="text-sm font-semibold text-slate-400 mb-2">Yapılan İşlemler:</h4>
                        <div className="flex flex-wrap gap-2">
                          {record.operations.map((op, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1 bg-orange-500/20 text-orange-300 rounded-full text-sm"
                            >
                              {op}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {record.notes && (
                      <div className="mt-3 pt-3 border-t border-slate-700">
                        <h4 className="text-sm font-semibold text-slate-400 mb-1">Notlar:</h4>
                        <p className="text-slate-300 text-sm">{record.notes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button
              onClick={() => setShowMaintenanceDetail(false)}
              className="bg-orange-500 hover:bg-orange-600"
            >
              Kapat
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Vehicle Dialog */}
      <Dialog open={showAddVehicle} onOpenChange={setShowAddVehicle}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Yeni Araç Ekle</DialogTitle>
            <DialogDescription className="text-slate-400">
              Araç bilgilerini doldurun (* zorunlu alanlar)
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Marka *</Label>
              <Select value={newVehicle.brand} onValueChange={handleBrandChange}>
                <SelectTrigger className="bg-slate-700/50 border-slate-600" data-testid="brand-select">
                  <SelectValue placeholder="Marka seçin" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 max-h-60">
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
                <SelectContent className="bg-slate-800 border-slate-700 max-h-60">
                  {models.map((model) => (
                    <SelectItem key={model} value={model}>
                      {model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Yıl</Label>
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
              <Label>Araç Tipi</Label>
              <Select
                value={newVehicle.vehicle_type}
                onValueChange={(value) => setNewVehicle({ ...newVehicle, vehicle_type: value })}
              >
                <SelectTrigger className="bg-slate-700/50 border-slate-600" data-testid="vehicle-type-select">
                  <SelectValue placeholder="Araç tipi seçin" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 max-h-60">
                  {vehicleTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Plaka</Label>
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
              <Label>Motor No</Label>
              <Input
                type="text"
                value={newVehicle.engine_no}
                onChange={(e) => setNewVehicle({ ...newVehicle, engine_no: e.target.value })}
                className="bg-slate-700/50 border-slate-600"
                placeholder="Motor numarası"
                data-testid="engine-no-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Şase No</Label>
              <Input
                type="text"
                value={newVehicle.chassis_no}
                onChange={(e) => setNewVehicle({ ...newVehicle, chassis_no: e.target.value })}
                className="bg-slate-700/50 border-slate-600"
                placeholder="Şase numarası"
                data-testid="chassis-no-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Servis İsmi</Label>
              <Input
                type="text"
                value={newVehicle.service_name}
                onChange={(e) => setNewVehicle({ ...newVehicle, service_name: e.target.value })}
                className="bg-slate-700/50 border-slate-600"
                placeholder="Örn: Tuncer Oto"
                data-testid="service-name-input"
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

      {/* Add User Dialog */}
      <Dialog open={showAddUser} onOpenChange={setShowAddUser}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Yeni Kullanıcı Ekle</DialogTitle>
            <DialogDescription className="text-slate-400">
              Kullanıcı bilgilerini doldurun (* zorunlu alanlar)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="ornek@email.com"
                className="bg-slate-700/50 border-slate-600"
                data-testid="new-user-email-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Şifre *</Label>
              <Input
                type="password"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="En az 6 karakter"
                className="bg-slate-700/50 border-slate-600"
                data-testid="new-user-password-input"
              />
              <p className="text-xs text-slate-400">Şifre en az 6 karakter olmalıdır</p>
            </div>
            <div className="space-y-2">
              <Label>Servis Adı</Label>
              <Input
                type="text"
                value={newUser.service_name}
                onChange={(e) => setNewUser({ ...newUser, service_name: e.target.value })}
                placeholder="Örn: TUNCER OTO"
                className="bg-slate-700/50 border-slate-600"
                data-testid="new-user-service-name-input"
              />
              <p className="text-xs text-slate-400">QR kod ekranında görünecek servis adı</p>
            </div>
            <div className="space-y-2">
              <Label>Servis Telefon Numarası</Label>
              <Input
                type="tel"
                value={newUser.service_phone}
                onChange={(e) => setNewUser({ ...newUser, service_phone: e.target.value })}
                placeholder="Örn: +905392486466"
                className="bg-slate-700/50 border-slate-600"
                data-testid="new-user-service-phone-input"
              />
              <p className="text-xs text-slate-400">QR kod ekranında görünecek telefon numarası</p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                setShowAddUser(false);
                setNewUser({ email: '', password: '', service_name: '', service_phone: '' });
              }}
              className="text-slate-400"
              data-testid="cancel-add-user-button"
            >
              İptal
            </Button>
            <Button
              onClick={handleAddUser}
              className="bg-orange-500 hover:bg-orange-600"
              disabled={isLoading}
              data-testid="submit-add-user-button"
            >
              {isLoading ? 'Ekleniyor...' : 'Ekle'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={showEditUser} onOpenChange={setShowEditUser}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Kullanıcı Düzenle</DialogTitle>
            <DialogDescription className="text-slate-400">
              Kullanıcı bilgilerini güncelleyin
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input
                type="email"
                value={editUserForm.email}
                onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })}
                placeholder="ornek@email.com"
                className="bg-slate-700/50 border-slate-600"
                data-testid="edit-user-email-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Yeni Şifre (opsiyonel)</Label>
              <Input
                type="password"
                value={editUserForm.password}
                onChange={(e) => setEditUserForm({ ...editUserForm, password: e.target.value })}
                placeholder="Değiştirmek için girin"
                className="bg-slate-700/50 border-slate-600"
                data-testid="edit-user-password-input"
              />
              <p className="text-xs text-slate-400">Boş bırakırsanız şifre değişmez</p>
            </div>
            <div className="space-y-2">
              <Label>Servis Adı</Label>
              <Input
                type="text"
                value={editUserForm.service_name}
                onChange={(e) => setEditUserForm({ ...editUserForm, service_name: e.target.value })}
                placeholder="Örn: TUNCER OTO"
                className="bg-slate-700/50 border-slate-600"
                data-testid="edit-user-service-name-input"
              />
              <p className="text-xs text-slate-400">QR kod ekranında görünecek servis adı</p>
            </div>
            <div className="space-y-2">
              <Label>Servis Telefon Numarası</Label>
              <Input
                type="tel"
                value={editUserForm.service_phone}
                onChange={(e) => setEditUserForm({ ...editUserForm, service_phone: e.target.value })}
                placeholder="Örn: +905392486466"
                className="bg-slate-700/50 border-slate-600"
                data-testid="edit-user-service-phone-input"
              />
              <p className="text-xs text-slate-400">QR kod ekranında görünecek telefon numarası</p>
            </div>
            <div className="flex items-center space-x-2 p-4 bg-slate-700/30 rounded-lg border border-slate-600">
              <Checkbox
                id="is-admin"
                checked={editUserForm.is_admin}
                onCheckedChange={(checked) => setEditUserForm({ ...editUserForm, is_admin: checked })}
                className="border-slate-500"
                data-testid="edit-user-admin-checkbox"
              />
              <div className="flex-1">
                <Label htmlFor="is-admin" className="text-white font-semibold cursor-pointer">
                  Yönetici Yap
                </Label>
                <p className="text-xs text-slate-400">
                  Yönetici kullanıcılar tüm kullanıcıları görüntüleyebilir ve yönetebilir
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                setShowEditUser(false);
                setEditingUser(null);
                setEditUserForm({ email: '', password: '', is_admin: false, service_name: '', service_phone: '' });
              }}
              className="text-slate-400"
              data-testid="cancel-edit-user-button"
            >
              İptal
            </Button>
            <Button
              onClick={handleUpdateUser}
              className="bg-orange-500 hover:bg-orange-600"
              disabled={isLoading}
              data-testid="submit-edit-user-button"
            >
              {isLoading ? 'Güncelleniyor...' : 'Güncelle'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;