import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import { useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Car, Wrench, Calendar, DollarSign, Phone } from 'lucide-react';

const PublicVehicle = () => {
  const { qrToken } = useParams();
  const [vehicleData, setVehicleData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchVehicleData();
  }, [qrToken]);

  const fetchVehicleData = async () => {
    try {
      const response = await axios.get(`${API}/public/vehicle/${qrToken}`);
      setVehicleData(response.data);
    } catch (error) {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error || !vehicleData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <Card className="glass border-slate-700/50 max-w-md w-full mx-4">
          <CardContent className="text-center py-12">
            <Car className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Araç Bulunamadı</h2>
            <p className="text-slate-400">Bu QR kod geçersiz veya araç silinmiş olabilir</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" data-testid="public-vehicle-view">
      {/* Header */}
      <header className="glass border-b border-slate-700/50">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <Car className="w-6 h-6 text-orange-500" />
            </div>
            <h1 className="text-3xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
              Araç Bakım Bilgileri
            </h1>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
            <h2 className="text-2xl font-bold text-white mb-2">
              {vehicleData.brand} {vehicleData.model}
            </h2>
            <p className="text-slate-400">
              {vehicleData.year && `${vehicleData.year} • `}
              {vehicleData.license_plate || 'Plaka bilgisi yok'}
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Service Contact Section */}
        {(vehicleData.service_phone || vehicleData.service_name) && (
          <div className="mb-8">
            {/* Service Name */}
            {vehicleData.service_name && (
              <div className="text-center mb-3">
                <p className="text-orange-400 font-semibold text-lg">
                  {vehicleData.service_name}
                </p>
              </div>
            )}
            
            {/* Call Service Button */}
            {vehicleData.service_phone && (
              <a href={`tel:${vehicleData.service_phone}`}>
                <Button
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white py-6 text-lg font-bold"
                  data-testid="call-service-button"
                >
                  <Phone className="w-5 h-5 mr-2" />
                  Servisi Ara
                </Button>
              </a>
            )}
          </div>
        )}

        {/* Maintenance Records */}
        <h3 className="text-2xl font-bold text-white mb-6" style={{ fontFamily: 'Space Grotesk' }}>
          Bakım Geçmişi
        </h3>

        {vehicleData.maintenance_records.length === 0 ? (
          <Card className="glass border-slate-700/50 text-center py-12">
            <CardContent>
              <Wrench className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Henüz bakım kaydı yok</h3>
              <p className="text-slate-400">Bu araç için henüz bakım kaydı bulunmamaktadır</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {vehicleData.maintenance_records.map((record) => (
              <Card key={record.id} className="card" data-testid="public-maintenance-record">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-white text-lg mb-2 flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-orange-500" />
                        {new Date(record.date).toLocaleDateString('tr-TR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </CardTitle>
                      <div className="flex items-center gap-4 text-slate-400">
                        <span className="font-semibold">{record.km_at_maintenance.toLocaleString()} km</span>
                        {record.labor_cost > 0 && (
                          <span className="flex items-center gap-1 text-orange-400">
                            <DollarSign className="w-4 h-4" />
                            {record.labor_cost.toLocaleString()} ₺
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {record.operations && record.operations.length > 0 && (
                    <div className="mb-3">
                      <h4 className="text-sm font-semibold text-slate-400 mb-2 flex items-center gap-2">
                        <Wrench className="w-4 h-4" />
                        Yapılan İşlemler:
                      </h4>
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

        {/* Footer */}
        <div className="mt-12 text-center">
          <div className="inline-flex items-center gap-2 text-slate-400">
            <Car className="w-5 h-5 text-orange-500" />
            <span>Araç Bakım Takip Sistemi</span>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PublicVehicle;