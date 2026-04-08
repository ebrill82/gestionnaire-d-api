'use client';

import { useCallback, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Upload,
  Link,
  FileJson,
  Code,
  Globe,
  Github,
  Sparkles,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { submitApiSchema, type SubmitApiFormData } from '@/schemas/api';
import { useUiStore, useApiStore } from '@/stores/index';
import type { ApiEntryWithAnalysis } from '@/types/api';

type SourceTab = 'url' | 'openapi' | 'code';

export default function ApiSubmitForm() {
  const [activeSourceTab, setActiveSourceTab] = useState<SourceTab>('url');
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const addApi = useApiStore((s) => s.addApi);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<SubmitApiFormData>({
    resolver: zodResolver(submitApiSchema),
    defaultValues: {
      name: '',
      description: '',
      sourceType: 'url',
      url: '',
      openApiSpec: '',
      codeSnippet: '',
      officialUrl: '',
      repoUrl: '',
    },
  });

  const sourceType = watch('sourceType');
  const openApiSpec = watch('openApiSpec');

  const handleSourceTabChange = useCallback(
    (tab: string) => {
      const val = tab as SourceTab;
      setActiveSourceTab(val);
      setValue('sourceType', val);
      // Clear other source fields
      if (val !== 'url') setValue('url', '');
      if (val !== 'openapi') setValue('openApiSpec', '');
      if (val !== 'code') setValue('codeSnippet', '');
    },
    [setValue]
  );

  // ---- File drag & drop for OpenAPI tab ----
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const readAndSetFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result;
        if (typeof content === 'string') {
          setValue('openApiSpec', content);
          toast.success(`Fichier "${file.name}" chargé avec succès`);
        }
      };
      reader.onerror = () => {
        toast.error('Erreur lors de la lecture du fichier');
      };
      reader.readAsText(file);
    },
    [setValue]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      const accepted = files.find((f) => {
        const name = f.name.toLowerCase();
        return name.endsWith('.json') || name.endsWith('.yaml') || name.endsWith('.yml');
      });

      if (accepted) {
        readAndSetFile(accepted);
      } else {
        toast.error(
          'Format non supporté. Veuillez déposer un fichier .json, .yaml ou .yml'
        );
      }
    },
    [readAndSetFile]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        readAndSetFile(file);
      }
      // Reset input so the same file can be re-selected
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [readAndSetFile]
  );

  // ---- Submit ----
  const onSubmit = useCallback(
    async (data: SubmitApiFormData) => {
      setIsSubmitting(true);
      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });

        const result = await response.json();

        if (!response.ok) {
          const detail =
            result?.details?.fieldErrors
              ? Object.values(result.details.fieldErrors)
                  .flat()
                  .join(', ')
              : result?.error || 'Erreur lors de la soumission';
          throw new Error(detail);
        }

        toast.success('API soumise et analysée avec succès !');

        if (result.data) {
          addApi(result.data as ApiEntryWithAnalysis);
        }

        reset();
        setActiveSourceTab('url');
        setActiveTab('library');
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Erreur lors de la soumission';
        toast.error(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [addApi, reset, setActiveTab]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' as const }}
      className="mx-auto w-full max-w-3xl px-4 py-8"
    >
      {/* Back button */}
      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-6"
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setActiveTab('dashboard')}
          className="gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Retour au tableau de bord
        </Button>
      </motion.div>

      {/* Main card */}
      <Card className="overflow-hidden border-0 shadow-lg bg-gradient-to-br from-white via-card to-muted/30">
        <CardHeader className="space-y-3 pb-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 }}
            className="flex items-center gap-3"
          >
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5">
              <Sparkles className="size-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold tracking-tight">
                Soumettre une API
              </CardTitle>
              <CardDescription className="text-sm text-muted-foreground">
                Ajoutez une nouvelle API à votre bibliothèque pour l&apos;analyser automatiquement
              </CardDescription>
            </div>
          </motion.div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* ---- Name ---- */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="space-y-2"
            >
              <Label htmlFor="api-name" className="text-sm font-medium">
                Nom de l&apos;API <span className="text-destructive">*</span>
              </Label>
              <Input
                id="api-name"
                placeholder="Ex : Stripe API, GitHub REST API..."
                className="h-10"
                {...register('name')}
              />
              <AnimatePresence>
                {errors.name && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-1.5 text-xs text-destructive"
                  >
                    <AlertCircle className="size-3 shrink-0" />
                    {errors.name.message}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>

            {/* ---- Description ---- */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="space-y-2"
            >
              <Label htmlFor="api-description" className="text-sm font-medium">
                Description
              </Label>
              <Textarea
                id="api-description"
                placeholder="Décrivez brièvement cette API, son usage principal..."
                rows={3}
                className="resize-none"
                {...register('description')}
              />
              <AnimatePresence>
                {errors.description && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-1.5 text-xs text-destructive"
                  >
                    <AlertCircle className="size-3 shrink-0" />
                    {errors.description.message}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>

            {/* ---- Source Type Tabs ---- */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-3"
            >
              <Label className="text-sm font-medium">
                Type de source <span className="text-destructive">*</span>
              </Label>

              <Tabs
                value={activeSourceTab}
                onValueChange={handleSourceTabChange}
                className="w-full"
              >
                <TabsList className="w-full grid grid-cols-3">
                  <TabsTrigger
                    value="url"
                    className="gap-2 text-xs sm:text-sm"
                  >
                    <Globe className="size-3.5" />
                    <span className="hidden sm:inline">URL</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="openapi"
                    className="gap-2 text-xs sm:text-sm"
                  >
                    <FileJson className="size-3.5" />
                    <span className="hidden sm:inline">OpenAPI / Swagger</span>
                    <span className="sm:hidden">OpenAPI</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="code"
                    className="gap-2 text-xs sm:text-sm"
                  >
                    <Code className="size-3.5" />
                    <span className="hidden sm:inline">Code Source</span>
                    <span className="sm:hidden">Code</span>
                  </TabsTrigger>
                </TabsList>

                {/* URL Tab */}
                <TabsContent value="url" className="mt-3">
                  <div className="space-y-2">
                    <Label htmlFor="api-url" className="text-xs text-muted-foreground">
                      URL de l&apos;API ou de sa documentation
                    </Label>
                    <div className="relative">
                      <Link className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="api-url"
                        placeholder="https://api.exemple.com/v1"
                        className="pl-10 h-10"
                        {...register('url')}
                      />
                    </div>
                    <AnimatePresence>
                      {errors.url && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-center gap-1.5 text-xs text-destructive"
                        >
                          <AlertCircle className="size-3 shrink-0" />
                          {errors.url.message}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </TabsContent>

                {/* OpenAPI Tab */}
                <TabsContent value="openapi" className="mt-3">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs text-muted-foreground">
                        Spécification OpenAPI (JSON ou YAML)
                      </Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1.5 h-7 text-xs"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload className="size-3" />
                        Importer
                      </Button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,.yaml,.yml"
                        className="hidden"
                        onChange={handleFileSelect}
                      />
                    </div>

                    {/* Drop zone */}
                    <div
                      ref={dropZoneRef}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`
                        relative rounded-lg border-2 border-dashed transition-all duration-200
                        ${
                          isDragging
                            ? 'border-primary bg-primary/5 scale-[1.01]'
                            : 'border-muted-foreground/25 hover:border-muted-foreground/40'
                        }
                      `}
                    >
                      <Textarea
                        placeholder='{"openapi": "3.0.0", "info": {...}, "paths": {...}}'
                        rows={10}
                        className={`
                          resize-none rounded-none border-0 bg-transparent font-mono text-sm
                          focus-visible:ring-0 focus-visible:border-0
                          ${isDragging ? 'opacity-50' : ''}
                        `}
                        {...register('openApiSpec')}
                      />

                      {/* Drop overlay */}
                      <AnimatePresence>
                        {isDragging && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-primary/10 backdrop-blur-sm"
                          >
                            <Upload className="size-8 text-primary mb-2" />
                            <p className="text-sm font-medium text-primary">
                              Déposez votre fichier ici
                            </p>
                            <Badge variant="secondary" className="mt-1 text-xs">
                              .json, .yaml, .yml
                            </Badge>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Empty state indicator */}
                      {!openApiSpec && !isDragging && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <FileJson className="size-8 text-muted-foreground/30 mb-2" />
                          <p className="text-xs text-muted-foreground/50">
                            Collez votre spécification ou glissez-déposez un fichier
                          </p>
                        </div>
                      )}
                    </div>

                    <AnimatePresence>
                      {errors.openApiSpec && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-center gap-1.5 text-xs text-destructive"
                        >
                          <AlertCircle className="size-3 shrink-0" />
                          {errors.openApiSpec.message}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </TabsContent>

                {/* Code Tab */}
                <TabsContent value="code" className="mt-3">
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">
                      Extrait de code source
                    </Label>
                    <Textarea
                      placeholder={`// Collez ici le code source de votre API\n// Controllers, routes, handlers...\napp.get('/users', async (req, res) => {\n  const users = await User.findAll();\n  res.json(users);\n});`}
                      rows={10}
                      className="resize-none font-mono text-sm"
                      {...register('codeSnippet')}
                    />
                    <AnimatePresence>
                      {errors.codeSnippet && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-center gap-1.5 text-xs text-destructive"
                        >
                          <AlertCircle className="size-3 shrink-0" />
                          {errors.codeSnippet.message}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </TabsContent>
              </Tabs>

              {/* Source type error */}
              <AnimatePresence>
                {errors.sourceType && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-1.5 text-xs text-destructive"
                  >
                    <AlertCircle className="size-3 shrink-0" />
                    {errors.sourceType.message}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>

            {/* ---- Optional URLs ---- */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {/* Official URL */}
              <div className="space-y-2">
                <Label htmlFor="official-url" className="text-xs text-muted-foreground">
                  <Globe className="inline size-3 mr-1" />
                  Site officiel
                </Label>
                <Input
                  id="official-url"
                  placeholder="https://example.com"
                  className="h-9 text-sm"
                  {...register('officialUrl')}
                />
                <AnimatePresence>
                  {errors.officialUrl && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-destructive"
                    >
                      {errors.officialUrl.message}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Repo URL */}
              <div className="space-y-2">
                <Label htmlFor="repo-url" className="text-xs text-muted-foreground">
                  <Github className="inline size-3 mr-1" />
                  Dépôt source
                </Label>
                <Input
                  id="repo-url"
                  placeholder="https://github.com/org/repo"
                  className="h-9 text-sm"
                  {...register('repoUrl')}
                />
                <AnimatePresence>
                  {errors.repoUrl && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-destructive"
                    >
                      {errors.repoUrl.message}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>

            {/* ---- Divider ---- */}
            <div className="border-t" />

            {/* ---- Submit ---- */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3"
            >
              <p className="text-xs text-muted-foreground text-center sm:text-left">
                L&apos;analyse automatique sera lancée après la soumission
              </p>

              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="relative gap-2 min-w-[180px] h-10 font-medium"
                >
                  <AnimatePresence mode="wait">
                    {isSubmitting ? (
                      <motion.span
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <Loader2 className="size-4 animate-spin" />
                        Analyse en cours...
                      </motion.span>
                    ) : (
                      <motion.span
                        key="submit"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <Sparkles className="size-4" />
                        Soumettre &amp; Analyser
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Button>
              </motion.div>
            </motion.div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
