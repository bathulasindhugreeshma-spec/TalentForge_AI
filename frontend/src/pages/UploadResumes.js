import React, { useState } from 'react';
import { MainLayout } from '../components/layout/MainLayout';
import { resumesAPI } from '../lib/api';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { toast } from 'sonner';

const UploadResumes = () => {
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState([]);

  const onDrop = async (acceptedFiles) => {
    setUploading(true);
    setResults([]);
    try {
      const response = await resumesAPI.upload(acceptedFiles);
      setResults(response.data.results);
      const successCount = response.data.results.filter(r => r.status === 'success').length;
      toast.success(`${successCount} resume(s) uploaded successfully`);
    } catch (error) {
      toast.error('Failed to upload resumes');
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    multiple: true
  });

  return (
    <MainLayout>
      <div className="space-y-6" data-testid="upload-page">
        <div>
          <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight">Upload Resumes</h1>
          <p className="text-muted-foreground mt-1">Upload candidate resumes for AI-powered parsing and analysis</p>
        </div>

        <Card className="p-8">
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer ${
              isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
            }`}
            data-testid="dropzone"
          >
            <input {...getInputProps()} />
            <UploadCloud className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            {isDragActive ? (
              <p className="text-lg font-medium">Drop files here...</p>
            ) : (
              <div className="space-y-2">
                <p className="text-lg font-medium">Drag & drop resumes here</p>
                <p className="text-sm text-muted-foreground">or click to select files</p>
                <p className="text-xs text-muted-foreground">Supports PDF, DOC, DOCX</p>
              </div>
            )}
          </div>
        </Card>

        {uploading && (
          <Card className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Processing resumes...</p>
          </Card>
        )}

        {results.length > 0 && (
          <Card className="p-6">
            <h3 className="text-xl font-heading font-semibold mb-4">Upload Results</h3>
            <div className="space-y-2">
              {results.map((result, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg border border-border">
                  <div className="flex items-center gap-3">
                    {result.status === 'success' ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span className="text-sm">{result.filename}</span>
                  </div>
                  {result.message && (
                    <span className="text-xs text-muted-foreground">{result.message}</span>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default UploadResumes;