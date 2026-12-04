import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { compressImageFile, compressToDataUrl } from '../utils/imageCompressor';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  Eye,
  Plus,
  X,
  Image,
  ExternalLink
} from 'lucide-react';

export default function VendorDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(false);
  const [fileName, setFileName] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);

  const [docForm, setDocForm] = useState({
    documentType: 'FSSAI_LICENSE',
    documentUrl: ''
  });

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/documents');
      if (res.success && res.data) {
        setDocuments(res.data);
      }
    } catch (err) {
      console.error('Failed to load documents', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  // Authenticated file upload helper using backend Cloudinary integration with client-side compression & compact DataURL fallback
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setFileName(file.name);
    setUploadProgress(true);
    try {
      const isPdf = file.type === 'application/pdf';
      const processedFile = isPdf ? file : await compressImageFile(file, 1280, 0.78);

      const formData = new FormData();
      formData.append('image', processedFile);
      formData.append('file', processedFile);
      formData.append('document', processedFile);
      formData.append('folder', 'jain-vendor-documents');

      const endpoint = isPdf ? '/upload/document' : '/upload/image';

      const res = await api.post(endpoint, formData, {
        timeout: 15000
      });

      if (res.success && res.data?.url) {
        setDocForm((prev) => ({ ...prev, documentUrl: res.data.url }));
      } else {
        throw new Error(res.message || 'Upload did not return URL');
      }
    } catch (err) {
      console.warn('Backend upload error, using instant compact data URL fallback', err);
      try {
        const compactDataUrl = await compressToDataUrl(file, 1200, 0.75);
        setDocForm((prev) => ({ ...prev, documentUrl: compactDataUrl }));
      } catch (readErr) {
        alert(err.message || 'Failed to process file. Please try another image.');
      }
    } finally {
      setUploadProgress(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!docForm.documentUrl) {
      alert('Please provide a document image or file URL.');
      return;
    }
    setUploading(true);
    try {
      const res = await api.post('/vendor/documents', docForm);
      if (res.success) {
        setShowModal(false);
        setDocForm({ documentType: 'FSSAI_LICENSE', documentUrl: '' });
        fetchDocuments();
      }
    } catch (err) {
      alert(err.message || 'Failed to submit document.');
    } finally {
      setUploading(false);
    }
  };

  const docTypeLabels = {
    FSSAI_LICENSE: 'FSSAI Food Safety License',
    PAN_CARD: 'Business / Proprietor PAN Card',
    AADHAAR: 'Identity Document (Aadhaar / Voter ID)',
    KITCHEN_PHOTO: 'Hygienic Kitchen Inspection Photo',
    BANK_PROOF: 'Bank Cancelled Cheque / Statement',
    AHIMSA_AFFIDAVIT: 'Signed Partner Hygiene & Quality Declaration'
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Legal Documents & Certifications Vault</h1>
          <p className="text-xs text-gray-500">
            Upload and review mandatory FSSAI license, tax IDs, kitchen photos, and signed hygiene declarations
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-maroon text-white font-bold rounded-xl text-xs hover:bg-maroon-dark transition shadow-sm"
        >
          <Plus size={16} />
          <span>Upload Document</span>
        </button>
      </div>

      {/* Trust & Compliance Guidelines */}
      <div className="bg-cream/60 border border-saffron/40 p-4 rounded-xl flex items-start space-x-3 text-xs text-gray-700">
        <ShieldCheck className="text-green-700 shrink-0 mt-0.5" size={18} />
        <div>
          <p className="font-bold text-gray-900">Mandatory FSSAI &amp; Food Safety Protocol</p>
          <p className="mt-1 leading-relaxed">
            All partner kitchens must maintain a valid 14-digit FSSAI license and an active hygiene compliance declaration. Documents uploaded are reviewed by the Super Admin team within 24 hours.
          </p>
        </div>
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full bg-white p-12 text-center text-gray-400 text-sm">
            Loading documents vault...
          </div>
        ) : documents.length === 0 ? (
          <div className="col-span-full bg-white p-12 rounded-xl border border-dashed border-gray-300 text-center">
            <FileText size={36} className="mx-auto text-gray-300 mb-2" />
            <h3 className="font-bold text-gray-800 text-sm">No regulatory documents uploaded</h3>
            <p className="text-xs text-gray-500 mt-1">
              Click "Upload Document" to submit your FSSAI certificate, PAN card, or kitchen photos.
            </p>
          </div>
        ) : (
          documents.map((doc) => (
            <div key={doc._id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between hover:border-saffron/40 transition">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                    {doc.documentType}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center space-x-1 ${
                    doc.verificationStatus === 'APPROVED' || doc.verificationStatus === 'VERIFIED'
                      ? 'bg-green-100 text-green-800'
                      : doc.verificationStatus === 'REJECTED'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {doc.verificationStatus === 'APPROVED' || doc.verificationStatus === 'VERIFIED' ? (
                      <CheckCircle2 size={10} />
                    ) : (
                      <Clock size={10} />
                    )}
                    <span>{doc.verificationStatus || 'PENDING'}</span>
                  </span>
                </div>

                <h4 className="font-bold text-gray-900 text-sm">
                  {docTypeLabels[doc.documentType] || doc.documentType}
                </h4>
                <p className="text-[11px] text-gray-400 mt-1">
                  Uploaded: {new Date(doc.createdAt).toLocaleDateString()}
                </p>

                {doc.documentUrl && (
                  <div className="mt-3 rounded-lg overflow-hidden border bg-gray-50 h-32 flex items-center justify-center">
                    <img
                      src={doc.documentUrl}
                      alt={doc.documentType}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t flex items-center justify-between">
                <a
                  href={doc.documentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-maroon hover:underline flex items-center space-x-1"
                >
                  <Eye size={13} />
                  <span>View Original Document</span>
                </a>
                <ExternalLink size={13} className="text-gray-400" />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Upload Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-base font-bold text-gray-900 flex items-center space-x-2">
                <UploadCloud className="text-maroon" size={20} />
                <span>Upload Verification Document</span>
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Document Category</label>
                <select
                  value={docForm.documentType}
                  onChange={(e) => setDocForm({ ...docForm, documentType: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl focus:ring-2 focus:ring-maroon focus:outline-none bg-white text-gray-900 font-medium"
                >
                  <option value="FSSAI_LICENSE">FSSAI Food Safety Certificate</option>
                  <option value="PAN_CARD">Permanent Account Number (PAN)</option>
                  <option value="AADHAAR">Owner Aadhaar / Identity Card</option>
                  <option value="KITCHEN_PHOTO">Hygienic Kitchen Facility Photo</option>
                  <option value="BANK_PROOF">Bank Passbook / Cancelled Cheque</option>
                  <option value="AHIMSA_AFFIDAVIT">Signed Hygiene & Quality Declaration</option>
                </select>
              </div>

              {/* Photo & Document Upload with Instant Preview */}
              <div>
                <label className="block font-semibold text-gray-700 mb-1.5">
                  Upload Photo or Document *
                </label>
                {docForm.documentUrl ? (
                  <div className="flex items-center gap-3 p-3 bg-cream/40 border border-saffron/40 rounded-2xl">
                    {docForm.documentUrl.startsWith('data:application/pdf') || docForm.documentUrl.toLowerCase().endsWith('.pdf') ? (
                      <div className="w-16 h-16 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-700 shrink-0">
                        <FileText size={28} />
                      </div>
                    ) : (
                      <img
                        src={docForm.documentUrl}
                        alt="Document Preview"
                        className="w-16 h-16 object-cover rounded-xl border border-gray-200 shadow-xs shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">
                        {fileName || 'Document File Attached'}
                      </p>
                      <p className="text-[10px] text-green-700 font-semibold flex items-center gap-1 mt-0.5">
                        <CheckCircle2 size={12} />
                        <span>Ready for verification</span>
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <label className="px-2.5 py-1 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-2xs">
                          <UploadCloud size={12} />
                          <span>Change Photo</span>
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            disabled={uploadProgress}
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setDocForm(prev => ({ ...prev, documentUrl: '' }));
                            setFileName('');
                          }}
                          className="px-2 py-1 text-red-600 hover:bg-red-50 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <X size={12} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label className={`border-2 border-dashed rounded-2xl p-5 flex flex-col items-center justify-center cursor-pointer transition ${
                    uploadProgress ? 'bg-gray-50 border-gray-300 opacity-60' : 'bg-cream/20 hover:bg-cream/50 border-saffron/50 hover:border-maroon'
                  }`}>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      disabled={uploadProgress}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <div className="w-12 h-12 rounded-full bg-cream border border-saffron/40 flex items-center justify-center text-maroon mb-2">
                      {uploadProgress ? (
                        <div className="w-5 h-5 border-2 border-maroon border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <UploadCloud size={22} />
                      )}
                    </div>
                    <span className="text-xs font-bold text-gray-800">
                      {uploadProgress ? 'Uploading Photo to Cloud...' : 'Click to Upload Document / Photo'}
                    </span>
                    <span className="text-[10px] text-gray-500 mt-1">
                      Supports JPG, PNG, WebP photo or PDF (up to 10MB)
                    </span>
                  </label>
                )}
              </div>

              {/* Optional Link fallback toggle */}
              <div className="pt-0.5">
                {!showUrlInput ? (
                  <button
                    type="button"
                    onClick={() => setShowUrlInput(true)}
                    className="text-[11px] text-gray-500 hover:text-maroon underline font-medium"
                  >
                    + Or paste direct document URL instead
                  </button>
                ) : (
                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="text-[11px] font-semibold text-gray-600">Document URL</label>
                      <button
                        type="button"
                        onClick={() => setShowUrlInput(false)}
                        className="text-[10px] text-gray-400 hover:text-gray-600 font-semibold"
                      >
                        Hide
                      </button>
                    </div>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={docForm.documentUrl}
                      onChange={(e) => setDocForm({ ...docForm, documentUrl: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl focus:ring-1 focus:ring-maroon focus:outline-none font-mono text-[11px]"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || uploadProgress || !docForm.documentUrl}
                  className="px-5 py-2 bg-maroon text-white font-bold rounded-xl hover:bg-maroon-dark transition flex items-center space-x-1.5 disabled:opacity-50 shadow"
                >
                  <UploadCloud size={14} />
                  <span>{uploading ? 'Submitting...' : 'Upload for Verification'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

