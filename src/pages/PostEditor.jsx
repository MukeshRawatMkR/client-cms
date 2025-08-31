import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/api';
import RichEditor from '@/components/RichEditor';
import { Save, Eye, ArrowLeft } from 'lucide-react';

const PostEditor = () => {
  const params = useParams();
  const [, setLocation] = useLocation();
  const isEditing = !!params.id;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [post, setPost] = useState({
    title: '',
    slug: '',
    content: '',
    excerpt: '',
    status: 'draft',
    categories: [],
    tags: [],
    isFeatured: false,
    featuredImage: ''
  });

  // Fetch post data if editing
  const { data: postData, isLoading } = useQuery({
    queryKey: ['/api/posts', params.id],
    enabled: isEditing,
  });

  // Fetch categories for selection
  const { data: categoriesData } = useQuery({
    queryKey: ['/api/categories'],
  });

  useEffect(() => {
    if (postData?.data) {
      setPost({
        ...postData.data,
        tags: postData.data.tags?.join(', ') || ''
      });
    }
  }, [postData]);

  // Auto-generate slug from title
  useEffect(() => {
    if (post.title && !isEditing) {
      const slug = post.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      setPost(prev => ({ ...prev, slug }));
    }
  }, [post.title, isEditing]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const payload = {
        ...data,
        tags: typeof data.tags === 'string' ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : data.tags
      };

      if (isEditing) {
        const response = await apiRequest('PUT', `/api/posts/${params.id}`, payload);
        return response.json();
      } else {
        const response = await apiRequest('POST', '/api/posts', payload);
        return response.json();
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/posts'] });
      toast({
        title: isEditing ? "Post updated" : "Post created",
        description: `Post has been successfully ${isEditing ? 'updated' : 'created'}.`,
      });
      if (!isEditing) {
        setLocation('/posts');
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSave = (status = post.status) => {
    const dataToSave = {
      ...post,
      status,
      ...(status === 'published' && !post.publishedAt && { publishedAt: new Date().toISOString() })
    };
    saveMutation.mutate(dataToSave);
  };

  const handleInputChange = (field, value) => {
    setPost(prev => ({ ...prev, [field]: value }));
  };

  if (isEditing && isLoading) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 space-y-6">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-96 w-full" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  const categories = categoriesData?.data?.categories || [];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/posts')}
            data-testid="button-back-to-posts"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Posts
          </Button>
          <div>
            <h1 className="text-2xl font-semibold text-foreground" data-testid="text-editor-title">
              {isEditing ? 'Edit Post' : 'Create New Post'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isEditing ? 'Update your existing post' : 'Create a new blog post or article'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            onClick={() => handleSave('draft')}
            disabled={saveMutation.isPending || !post.title.trim()}
            data-testid="button-save-draft"
          >
            <Save className="h-4 w-4 mr-2" />
            {saveMutation.isPending ? 'Saving...' : 'Save Draft'}
          </Button>
          
          {post.status === 'published' && (
            <Button
              variant="outline"
              onClick={() => window.open(`/posts/${post.slug}`, '_blank')}
              data-testid="button-preview-post"
            >
              <Eye className="h-4 w-4 mr-2" />
              Preview
            </Button>
          )}
          
          <Button
            onClick={() => handleSave('published')}
            disabled={saveMutation.isPending || !post.title.trim() || !post.content.trim()}
            data-testid="button-publish"
          >
            {post.status === 'published' ? 'Update' : 'Publish'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Editor */}
        <div className="lg:col-span-3 space-y-6">
          {/* Title and Slug */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={post.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder="Enter post title..."
                  className="text-lg font-medium"
                  data-testid="input-post-title"
                />
              </div>
              
              <div>
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  value={post.slug}
                  onChange={(e) => handleInputChange('slug', e.target.value)}
                  placeholder="post-url-slug"
                  data-testid="input-post-slug"
                />
              </div>
              
              <div>
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea
                  id="excerpt"
                  value={post.excerpt}
                  onChange={(e) => handleInputChange('excerpt', e.target.value)}
                  placeholder="Brief description of the post..."
                  rows={2}
                  data-testid="textarea-post-excerpt"
                />
              </div>
            </CardContent>
          </Card>

          {/* Content Editor */}
          <Card>
            <CardHeader>
              <CardTitle>Content</CardTitle>
            </CardHeader>
            <CardContent>
              <RichEditor
                value={post.content}
                onChange={(content) => handleInputChange('content', content)}
                placeholder="Start writing your post content..."
              />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Post Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Post Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  value={post.status}
                  onValueChange={(value) => handleInputChange('status', value)}
                >
                  <SelectTrigger data-testid="select-post-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="featured"
                  checked={post.isFeatured}
                  onCheckedChange={(checked) => handleInputChange('isFeatured', checked)}
                  data-testid="checkbox-featured"
                />
                <Label htmlFor="featured">Featured Post</Label>
              </div>
            </CardContent>
          </Card>

          {/* Categories */}
          <Card>
            <CardHeader>
              <CardTitle>Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {categories.map((category) => (
                  <div key={category.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`category-${category.id}`}
                      checked={post.categories.includes(category.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          handleInputChange('categories', [...post.categories, category.id]);
                        } else {
                          handleInputChange('categories', post.categories.filter(id => id !== category.id));
                        }
                      }}
                      data-testid={`checkbox-category-${category.id}`}
                    />
                    <Label htmlFor={`category-${category.id}`} className="text-sm">
                      {category.name}
                    </Label>
                  </div>
                ))}
                
                {categories.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No categories available. Create categories first.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Tags */}
          <Card>
            <CardHeader>
              <CardTitle>Tags</CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="tags">Tags (comma separated)</Label>
                <Input
                  id="tags"
                  value={post.tags}
                  onChange={(e) => handleInputChange('tags', e.target.value)}
                  placeholder="tag1, tag2, tag3"
                  data-testid="input-post-tags"
                />
              </div>
            </CardContent>
          </Card>

          {/* Featured Image */}
          <Card>
            <CardHeader>
              <CardTitle>Featured Image</CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="featuredImage">Image URL</Label>
                <Input
                  id="featuredImage"
                  value={post.featuredImage}
                  onChange={(e) => handleInputChange('featuredImage', e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  data-testid="input-featured-image"
                />
              </div>
              
              {post.featuredImage && (
                <div className="mt-3">
                  <img
                    src={post.featuredImage}
                    alt="Featured"
                    className="w-full h-32 object-cover rounded border"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PostEditor;
