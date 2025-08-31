import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { uploadFile, apiRequest } from '@/lib/api';
import { Upload, Search, Eye, Download, Trash2, Image, File, Plus, X } from 'lucide-react';

const MediaUploadZone = ({ onFileSelect, isUploading }) => {
  const fileInputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    onFileSelect(files);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    onFileSelect(files);
  };

  return (
    <div
      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
        isDragOver
          ? 'border-primary bg-primary/5'
          : 'border-border hover:border-primary'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      data-testid="upload-zone"
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileSelect}
        accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
        data-testid="file-input"
      />
      
      <div className="space-y-4">
        <div className="w-16 h-16 mx-auto bg-muted rounded-full flex items-center justify-center">
          <Upload className="h-8 w-8 text-muted-foreground" />
        </div>
        
        <div>
          <h3 className="text-lg font-medium text-foreground">
            {isUploading ? 'Uploading files...' : 'Upload your files'}
          </h3>
          <p className="text-muted-foreground">
            Drag and drop files here or click to browse
          </p>
        </div>
        
        <div className="text-sm text-muted-foreground">
          Supports: Images, Videos, Audio, Documents (Max 10MB each)
        </div>
      </div>
    </div>
  );
};

const MediaGrid = ({ media, onDelete, onView, isDeleting }) => {
  const getFileIcon = (type) => {
    switch (type) {
      case 'image':
        return Image;
      default:
        return File;
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!media || media.length === 0) {
    return (
      <div className="text-center py-12">
        <Image className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
        <h3 className="text-lg font-medium text-foreground mb-2">No media files</h3>
        <p className="text-muted-foreground">Upload your first file to get started</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {media.map((file) => {
        const FileIcon = getFileIcon(file.type);
        
        return (
          <div
            key={file.id}
            className="group relative bg-card border border-border rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
            data-testid={`media-item-${file.id}`}
          >
            <div className="aspect-square p-3 flex items-center justify-center bg-muted">
              {file.type === 'image' ? (
                <img
                  src={file.url}
                  alt={file.alt || file.originalName}
                  className="w-full h-full object-cover rounded"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div className={`${file.type === 'image' ? 'hidden' : 'flex'} items-center justify-center w-full h-full`}>
                <FileIcon className="h-8 w-8 text-muted-foreground" />
              </div>
            </div>
            
            <div className="p-3">
              <p className="text-xs font-medium text-foreground truncate" title={file.originalName}>
                {file.originalName}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(file.size)}
              </p>
            </div>
            
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    onView(file);
                  }}
                  data-testid={`button-view-${file.id}`}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(file.url, '_blank');
                  }}
                  data-testid={`button-download-${file.id}`}
                >
                  <Download className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(file.id);
                  }}
                  disabled={isDeleting}
                  data-testid={`button-delete-${file.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const MediaPage = () => {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [viewingFile, setViewingFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: mediaData, isLoading } = useQuery({
    queryKey: ['/api/media', { search, type: type === 'all' ? undefined : type }],
  });

  const uploadMutation = useMutation({
    mutationFn: async (files) => {
      const uploadPromises = files.map(async (file) => {
        const response = await uploadFile('/api/media', file);
        return response.json();
      });
      return Promise.all(uploadPromises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/media'] });
      setIsUploading(false);
      toast({
        title: "Files uploaded",
        description: "Your files have been successfully uploaded.",
      });
    },
    onError: (error) => {
      setIsUploading(false);
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (fileId) => {
      await apiRequest('DELETE', `/api/media/${fileId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/media'] });
      toast({
        title: "File deleted",
        description: "The file has been successfully deleted.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleFileUpload = (files) => {
    setIsUploading(true);
    uploadMutation.mutate(files);
  };

  const handleDelete = (fileId) => {
    if (confirm('Are you sure you want to delete this file?')) {
      deleteMutation.mutate(fileId);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-32 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[...Array(12)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-3">
                <Skeleton className="aspect-square w-full mb-2" />
                <Skeleton className="h-3 w-full mb-1" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const media = mediaData?.data?.media || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground" data-testid="text-media-title">
            Media Library
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your images, videos, and documents
          </p>
        </div>
      </div>

      {/* Upload Zone */}
      <Card>
        <CardContent className="p-6">
          <MediaUploadZone 
            onFileSelect={handleFileUpload} 
            isUploading={isUploading || uploadMutation.isPending}
          />
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-media"
          />
        </div>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-48" data-testid="select-type-filter">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="image">Images</SelectItem>
            <SelectItem value="video">Videos</SelectItem>
            <SelectItem value="audio">Audio</SelectItem>
            <SelectItem value="document">Documents</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Media Grid */}
      <MediaGrid
        media={media}
        onDelete={handleDelete}
        onView={setViewingFile}
        isDeleting={deleteMutation.isPending}
      />

      {/* File Viewer Modal */}
      <Dialog open={!!viewingFile} onOpenChange={() => setViewingFile(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>{viewingFile?.originalName}</DialogTitle>
                <DialogDescription>
                  {viewingFile?.type} • {viewingFile?.size && Math.round(viewingFile.size / 1024)}KB
                </DialogDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewingFile(null)}
                data-testid="button-close-viewer"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          
          <div className="mt-4">
            {viewingFile?.type === 'image' ? (
              <img
                src={viewingFile.url}
                alt={viewingFile.alt || viewingFile.originalName}
                className="w-full h-auto max-h-96 object-contain rounded"
              />
            ) : (
              <div className="flex items-center justify-center h-48 bg-muted rounded">
                <div className="text-center">
                  <File className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-muted-foreground">Preview not available</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => window.open(viewingFile.url, '_blank')}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MediaPage;
