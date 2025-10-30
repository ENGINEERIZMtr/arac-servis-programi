import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import axios from 'axios';
import { API } from '@/App';
import { toast } from 'sonner';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, Plus, QrCode, Share2, Wrench, Trash2, Printer, Edit } from 'lucide-react';
import QRCodeReact from 'react-qr-code';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const VehicleDetails = ({ onLogout }) => {
  const { vehicleId } = useParams();
  const navigate = useNavigate();
  const qrRef = useRef(null);
  const [vehicle, setVehicle] = useState(null);
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [maintenanceOperations, setMaintenanceOperations] = useState([]);
  const [qrData, setQrData] = useState(null);
  const [showQR, setShowQR] = useState(false);
  const [showAddMaintenance, setShowAddMaintenance] = useState(false);
  const [showEditMaintenance, setShowEditMaintenance] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedOperations, setSelectedOperations] = useState([]);
  const [editingRecord, setEditingRecord] = useState(null);
  
  // Separate state for each field to avoid object spread issues
  const [maintenanceKm, setMaintenanceKm] = useState('');
  const [maintenanceCost, setMaintenanceCost] = useState('');
  const [maintenancePerformedBy, setMaintenancePerformedBy] = useState('');
  const [maintenanceNotes, setMaintenanceNotes] = useState('');

  useEffect(() => {
    fetchVehicle();
    fetchMaintenanceRecords();
    fetchMaintenanceOperations();
  }, [vehicleId]);

  const fetchVehicle = async () => {
    try {
      const response = await axios.get(`${API}/vehicles/${vehicleId}`);
      setVehicle(response.data);
      // Set current km as default for maintenance
      setNewMaintenance(prev => ({ 
        ...prev, 
        km_at_maintenance: String(response.data.current_km || '')
      }));
    } catch (error) {
      toast.error('Araç bilgileri yüklenemedi');
      navigate('/dashboard');
    }
  };

  const fetchMaintenanceRecords = async () => {
    try {
      const response = await axios.get(`${API}/maintenance/vehicle/${vehicleId}`);
      setMaintenanceRecords(response.data);
    } catch (error) {
      console.error('Bakım kayıtları yüklenemedi', error);
    }
  };

  const fetchMaintenanceOperations = async () => {
    try {
      const response = await axios.get(`${API}/maintenance/operations`);
      setMaintenanceOperations(response.data.operations);
    } catch (error) {
      console.error('Bakım işlemleri yüklenemedi', error);
    }
  };

  const fetchQRCode = async () => {
    try {
      const response = await axios.get(`${API}/vehicles/${vehicleId}/qr`);
      setQrData(response.data);
      setShowQR(true);
    } catch (error) {
      toast.error('QR kod oluşturulamadı');
    }
  };

  const handleOperationToggle = (operation) => {
    setSelectedOperations((prev) =>
      prev.includes(operation) ? prev.filter((op) => op !== operation) : [...prev, operation]
    );
  };

  // Memoized input handlers for better performance
  const handleKmChange = useCallback((e) => {
    const val = e.target.value;
    setNewMaintenance(prev => ({ ...prev, km_at_maintenance: val }));
  }, []);

  const handleCostChange = useCallback((e) => {
    const val = e.target.value;
    setNewMaintenance(prev => ({ ...prev, labor_cost: val }));
  }, []);

  const handlePerformedByChange = useCallback((e) => {
    const val = e.target.value;
    setNewMaintenance(prev => ({ ...prev, performed_by: val }));
  }, []);

  const handleNotesChange = useCallback((e) => {
    const val = e.target.value;
    setNewMaintenance(prev => ({ ...prev, notes: val }));
  }, []);

  const handleAddMaintenance = async () => {
    if (!newMaintenance.km_at_maintenance) {
      toast.error('Kilometre bilgisi zorunludur');
      return;
    }

    if (!newMaintenance.performed_by || newMaintenance.performed_by.trim() === '') {
      toast.error('Bakım ve Kontrolü Sağlayan Kişi zorunludur');
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${API}/maintenance`, {
        vehicle_id: vehicleId,
        km_at_maintenance: parseInt(newMaintenance.km_at_maintenance),
        operations: selectedOperations,
        labor_cost: parseFloat(newMaintenance.labor_cost) || 0,
        performed_by: newMaintenance.performed_by.trim(),
        notes: newMaintenance.notes || null,
      });

      toast.success('Bakım kaydı eklendi');
      setShowAddMaintenance(false);
      setSelectedOperations([]);
      setNewMaintenance({
        km_at_maintenance: '',
        labor_cost: '',
        performed_by: '',
        notes: '',
      });
      fetchVehicle();
      fetchMaintenanceRecords();
    } catch (error) {
      toast.error('Bakım kaydı eklenemedi');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditMaintenance = (record) => {
    setEditingRecord(record);
    setSelectedOperations(record.operations || []);
    setNewMaintenance({
      km_at_maintenance: String(record.km_at_maintenance),
      labor_cost: String(record.labor_cost),
      performed_by: record.performed_by || '',
      notes: record.notes || '',
    });
    setShowEditMaintenance(true);
  };

  const handleUpdateMaintenance = async () => {
    if (!editingRecord) return;

    if (!newMaintenance.performed_by || newMaintenance.performed_by.trim() === '') {
      toast.error('Bakım ve Kontrolü Sağlayan Kişi zorunludur');
      return;
    }

    setIsLoading(true);
    try {
      await axios.put(`${API}/maintenance/${editingRecord.id}`, {
        km_at_maintenance: parseInt(newMaintenance.km_at_maintenance),
        operations: selectedOperations,
        labor_cost: parseFloat(newMaintenance.labor_cost) || 0,
        performed_by: newMaintenance.performed_by.trim(),
        notes: newMaintenance.notes || null,
      });

      toast.success('Bakım kaydı güncellendi');
      setShowEditMaintenance(false);
      setEditingRecord(null);
      setSelectedOperations([]);
      setNewMaintenance({
        km_at_maintenance: '',
        labor_cost: '',
        performed_by: '',
        notes: '',
      });
      fetchMaintenanceRecords();
    } catch (error) {
      toast.error('Bakım kaydı güncellenemedi');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteMaintenance = async (maintenanceId) => {
    if (!window.confirm('Bu bakım kaydını silmek istediğinize emin misiniz?')) {
      return;
    }

    try {
      await axios.delete(`${API}/maintenance/${maintenanceId}`);
      toast.success('Bakım kaydı silindi');
      fetchMaintenanceRecords();
    } catch (error) {
      toast.error('Bakım kaydı silinemedi');
    }
  };

  const handlePrintQR = async () => {
    if (!qrRef.current) return;

    try {
      const canvas = await html2canvas(qrRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 80;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const x = (pdf.internal.pageSize.getWidth() - imgWidth) / 2;
      const y = 20;

      pdf.text(`${vehicle.brand} ${vehicle.model}`, pdf.internal.pageSize.getWidth() / 2, 15, { align: 'center' });
      pdf.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);
      pdf.text('Servis Bilgileri için QR Kodu Okutun', pdf.internal.pageSize.getWidth() / 2, y + imgHeight + 10, {
        align: 'center',
      });

      pdf.save(`${vehicle.brand}-${vehicle.model}-QR.pdf`);
      toast.success('QR kod PDF olarak indirildi');
    } catch (error) {
      toast.error('QR kod yazdırılamadı');
    }
  };

  const handleShareQR = () => {
    if (qrData) {
      navigator.clipboard.writeText(qrData.qr_url);
      toast.success('Link kopyalandı!');
    }
  };

  if (!vehicle) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="spinner"></div>
      </div>
    );
  }

  const MaintenanceDialog = ({ open, onOpenChange, isEdit = false }) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Bakım Kaydını Düzenle' : 'Yeni Bakım Kaydı'}</DialogTitle>
          <DialogDescription className="text-slate-400">
            * ile işaretli alanlar zorunludur
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Kilometre *</Label>
              <input
                type="number"
                value={newMaintenance.km_at_maintenance}
                onChange={handleKmChange}
                className="flex h-9 w-full rounded-md border border-slate-600 bg-slate-700/50 px-3 py-1 text-base shadow-sm text-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                min="0"
                data-testid="maintenance-km-input"
              />
              <p className="text-xs text-slate-500">Bakım yapıldığı andaki kilometre</p>
            </div>
            <div className="space-y-2">
              <Label>İşçilik Maliyeti (₺) *</Label>
              <input
                type="number"
                value={newMaintenance.labor_cost}
                onChange={handleCostChange}
                className="flex h-9 w-full rounded-md border border-slate-600 bg-slate-700/50 px-3 py-1 text-base shadow-sm text-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                min="0"
                step="0.01"
                placeholder="0.00"
                data-testid="maintenance-cost-input"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Bakım ve Kontrolü Sağlayan Kişi *</Label>
            <input
              type="text"
              value={newMaintenance.performed_by}
              onChange={handlePerformedByChange}
              className="flex h-9 w-full rounded-md border border-slate-600 bg-slate-700/50 px-3 py-1 text-base shadow-sm text-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
              placeholder="Teknisyen adı veya servis sorumlusu"
              required
              data-testid="maintenance-performed-by-input"
            />
          </div>
          <div className="space-y-2">
            <Label>Yapılan İşlemler (birden fazla seçebilirsiniz)</Label>
            <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto p-3 bg-slate-700/30 rounded-lg border border-slate-600">
              {maintenanceOperations.map((operation) => (
                <div key={operation} className="flex items-center space-x-2">
                  <Checkbox
                    id={operation}
                    checked={selectedOperations.includes(operation)}
                    onCheckedChange={() => handleOperationToggle(operation)}
                    className="border-slate-500"
                  />
                  <label
                    htmlFor={operation}
                    className="text-sm text-slate-300 cursor-pointer hover:text-white"
                  >
                    {operation}
                  </label>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Notlar (Opsiyonel)</Label>
            <textarea
              value={newMaintenance.notes}
              onChange={handleNotesChange}
              className="flex min-h-[80px] w-full rounded-md border border-slate-600 bg-slate-700/50 px-3 py-2 text-base shadow-sm text-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
              rows={3}
              placeholder="Ek notlarınız..."
              data-testid="maintenance-notes-input"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => {
              onOpenChange(false);
              setSelectedOperations([]);
              setEditingRecord(null);
            }}
            className="text-slate-400"
            data-testid="cancel-add-maintenance-button"
          >
            İptal
          </Button>
          <Button
            onClick={isEdit ? handleUpdateMaintenance : handleAddMaintenance}
            className="bg-orange-500 hover:bg-orange-600"
            disabled={isLoading}
            data-testid="submit-add-maintenance-button"
          >
            {isLoading ? (isEdit ? 'Güncelleniyor...' : 'Ekleniyor...') : (isEdit ? 'Güncelle' : 'Ekle')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" data-testid="vehicle-details">
      {/* Header */}
      <header className="glass border-b border-slate-700/50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="text-slate-400 hover:text-white mb-4"
            data-testid="back-to-dashboard-button"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Geri Dön
          </Button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
                {vehicle.brand} {vehicle.model}
              </h1>
              <div className="flex flex-wrap gap-2 text-slate-400">
                {vehicle.year && <span>{vehicle.year}</span>}
                {vehicle.vehicle_type && <><span>•</span><span>{vehicle.vehicle_type}</span></>}
                {vehicle.license_plate && <><span>•</span><span>{vehicle.license_plate}</span></>}
                <span>•</span>
                <span>{vehicle.current_km.toLocaleString()} km</span>
              </div>
              {(vehicle.engine_no || vehicle.chassis_no) && (
                <div className="flex flex-wrap gap-3 text-sm text-slate-500 mt-2">
                  {vehicle.engine_no && <span>Motor No: {vehicle.engine_no}</span>}
                  {vehicle.chassis_no && <span>Şase No: {vehicle.chassis_no}</span>}
                </div>
              )}
            </div>
            <Button
              onClick={fetchQRCode}
              className="bg-orange-500 hover:bg-orange-600"
              data-testid="generate-qr-button"
            >
              <QrCode className="w-4 h-4 mr-2" />
              QR Kod
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
            Bakım Kayıtları
          </h2>
          <Button
            onClick={() => setShowAddMaintenance(true)}
            className="bg-orange-500 hover:bg-orange-600"
            data-testid="add-maintenance-button"
          >
            <Plus className="w-4 h-4 mr-2" />
            Bakım Ekle
          </Button>
        </div>

        {maintenanceRecords.length === 0 ? (
          <Card className="glass border-slate-700/50 text-center py-12">
            <CardContent>
              <Wrench className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Henüz bakım kaydı yok</h3>
              <p className="text-slate-400 mb-6">İlk bakım kaydınızı ekleyerek başlayın</p>
              <Button
                onClick={() => setShowAddMaintenance(true)}
                className="bg-orange-500 hover:bg-orange-600"
                data-testid="add-first-maintenance-button"
              >
                <Plus className="w-4 h-4 mr-2" />
                Bakım Ekle
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {maintenanceRecords.map((record) => (
              <Card key={record.id} className="card" data-testid="maintenance-record-card">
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
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditMaintenance(record)}
                        className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                        data-testid="edit-maintenance-button"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteMaintenance(record.id)}
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        data-testid="delete-maintenance-button"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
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
      </main>

      {/* QR Code Dialog */}
      <Dialog open={showQR} onOpenChange={setShowQR}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Araç QR Kodu</DialogTitle>
            <DialogDescription className="text-slate-400">
              Bu QR kodu paylaşarak müşterilerinizin araç bakım bilgilerine erişmesini sağlayın
            </DialogDescription>
          </DialogHeader>
          {qrData && (
            <div ref={qrRef} className="bg-white p-8 rounded-lg">
              <div className="text-center mb-4">
                <h3 className="text-xl font-bold text-slate-900">
                  {vehicle.brand} {vehicle.model}
                </h3>
                <p className="text-slate-600 text-sm">Servis Bakım Bilgileri</p>
              </div>
              <div className="flex justify-center mb-4">
                <QRCodeReact value={qrData.qr_url} size={200} />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={handleShareQR}
              className="border-slate-600 text-white hover:bg-slate-700"
              data-testid="share-qr-button"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Link Kopyala
            </Button>
            <Button
              onClick={handlePrintQR}
              className="bg-orange-500 hover:bg-orange-600"
              data-testid="print-qr-button"
            >
              <Printer className="w-4 h-4 mr-2" />
              Yazdır
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Maintenance Dialogs */}
      <MaintenanceDialog open={showAddMaintenance} onOpenChange={setShowAddMaintenance} isEdit={false} />
      <MaintenanceDialog open={showEditMaintenance} onOpenChange={setShowEditMaintenance} isEdit={true} />
    </div>
  );
};

export default VehicleDetails;