import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { 
  Bold, 
  Italic, 
  Underline, 
  List, 
  ListOrdered, 
  Link, 
  Image, 
  Code 
} from 'lucide-react';

const RichEditor = ({ value, onChange, placeholder = "Start writing..." }) => {
  const [content, setContent] = useState(value || '');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setContent(value || '');
  }, [value]);

  const handleContentChange = (newContent) => {
    setContent(newContent);
    onChange?.(newContent);
  };

  const formatText = (command, value = null) => {
    document.execCommand(command, false, value);
  };

  const handleKeyDown = (e) => {
    // Handle common keyboard shortcuts
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'b':
          e.preventDefault();
          formatText('bold');
          break;
        case 'i':
          e.preventDefault();
          formatText('italic');
          break;
        case 'u':
          e.preventDefault();
          formatText('underline');
          break;
      }
    }
  };

  return (
    <div className="border border-border rounded-lg overflow-hidden" data-testid="rich-editor">
      {/* Toolbar */}
      <div className="border-b border-border p-3 flex items-center space-x-2 bg-muted/30">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => formatText('bold')}
          data-testid="button-bold"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => formatText('italic')}
          data-testid="button-italic"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => formatText('underline')}
          data-testid="button-underline"
        >
          <Underline className="h-4 w-4" />
        </Button>
        
        <div className="w-px h-6 bg-border" />
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => formatText('insertUnorderedList')}
          data-testid="button-unordered-list"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => formatText('insertOrderedList')}
          data-testid="button-ordered-list"
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        
        <div className="w-px h-6 bg-border" />
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            const url = prompt('Enter URL:');
            if (url) formatText('createLink', url);
          }}
          data-testid="button-link"
        >
          <Link className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            const url = prompt('Enter image URL:');
            if (url) formatText('insertImage', url);
          }}
          data-testid="button-image"
        >
          <Image className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => formatText('formatBlock', 'pre')}
          data-testid="button-code"
        >
          <Code className="h-4 w-4" />
        </Button>
      </div>
      
      {/* Editor */}
      <div className="p-4 min-h-96">
        <div
          contentEditable
          className="prose max-w-none text-foreground focus:outline-none"
          style={{ minHeight: '300px' }}
          onInput={(e) => handleContentChange(e.target.innerHTML)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsEditing(true)}
          onBlur={() => setIsEditing(false)}
          suppressContentEditableWarning={true}
          dangerouslySetInnerHTML={{ __html: content }}
          data-testid="editor-content"
        />
        
        {!content && !isEditing && (
          <div className="text-muted-foreground italic pointer-events-none">
            {placeholder}
          </div>
        )}
      </div>
    </div>
  );
};

export default RichEditor;
