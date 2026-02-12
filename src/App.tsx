import { ChangeEvent, ReactNode, useMemo, useState } from 'react';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import TipsAndUpdatesIcon from '@mui/icons-material/TipsAndUpdates';
import Alert from '@mui/material/Alert';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select, { SelectChangeEvent } from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';

import { sampleLabels, samples, SampleName } from './data/samples';
import {
  buildNodeIndex,
  collectExpandedNodeIds,
  filterNodes,
  parseCubScoutPayload,
} from './lib/cubScoutAdapter';
import { ExplorerNode } from './types/cubScout';

const renderTreeNode = (
  node: ExplorerNode,
  selectedNodeId: string | null,
  onSelectNode: (nodeId: string) => void,
): ReactNode => {
  return (
    <TreeItem
      key={node.id}
      itemId={node.id}
      onClick={(event) => {
        event.stopPropagation();
        onSelectNode(node.id);
      }}
      label={
        <Stack direction='row' spacing={1} sx={{ alignItems: 'center', py: 0.25 }}>
          <Typography variant='body2' sx={{ fontWeight: node.id === selectedNodeId ? 700 : 500 }}>
            {node.label}
          </Typography>
          {node.subtitle && (
            <Chip
              size='small'
              variant='outlined'
              label={node.subtitle}
              sx={{
                maxWidth: 320,
                '.MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' },
              }}
            />
          )}
        </Stack>
      }
    >
      {node.children.map((child) => renderTreeNode(child, selectedNodeId, onSelectNode))}
    </TreeItem>
  );
};

const commandHints: Record<SampleName, string> = {
  ownership: 'cub-scout tree ownership --format json > ownership.json',
  runtime: 'cub-scout tree runtime --json > runtime.json',
  git: 'cub-scout tree git --format json > git.json',
};

export interface AppProps {
  authEnabled: boolean;
}

export function App({ authEnabled }: AppProps) {
  const [sampleName, setSampleName] = useState<SampleName>('ownership');
  const [rawJson, setRawJson] = useState(JSON.stringify(samples.ownership, null, 2));
  const [search, setSearch] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [model, setModel] = useState(() => parseCubScoutPayload(samples.ownership));
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(model.nodes[0]?.id ?? null);

  const filteredNodes = useMemo(() => filterNodes(model.nodes, search), [model.nodes, search]);
  const nodeIndex = useMemo(() => buildNodeIndex(model.nodes), [model.nodes]);
  const selectedNode = selectedNodeId ? nodeIndex.get(selectedNodeId) ?? null : null;
  const expandedNodeIds = useMemo(() => collectExpandedNodeIds(filteredNodes), [filteredNodes]);

  const loadParsedPayload = (payload: unknown) => {
    try {
      const parsedModel = parseCubScoutPayload(payload);
      setModel(parsedModel);
      setSelectedNodeId(parsedModel.nodes[0]?.id ?? null);
      setParseError(null);
      setSearch('');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to parse cub-scout payload.';
      setParseError(message);
    }
  };

  const handleApplyJson = () => {
    try {
      const payload = JSON.parse(rawJson) as unknown;
      loadParsedPayload(payload);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'JSON parse failed.';
      setParseError(message);
    }
  };

  const handleLoadSample = () => {
    const sample = samples[sampleName];
    setRawJson(JSON.stringify(sample, null, 2));
    loadParsedPayload(sample);
  };

  const handleSampleChange = (event: SelectChangeEvent) => {
    setSampleName(event.target.value as SampleName);
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const text = await file.text();
    setRawJson(text);
    event.target.value = '';
  };

  return (
    <Box>
      <AppBar position='sticky' elevation={0} color='inherit'>
        <Toolbar sx={{ borderBottom: '1px solid rgba(15, 118, 110, 0.15)' }}>
          <Stack direction='row' spacing={1.5} sx={{ alignItems: 'center', flexGrow: 1 }}>
            <AccountTreeIcon color='primary' />
            <Typography variant='h6'>cub-scout-ui</Typography>
            <Chip
              size='small'
              color={authEnabled ? 'primary' : 'default'}
              icon={authEnabled ? <CloudDoneIcon /> : undefined}
              label={authEnabled ? 'Connected auth mode' : 'Local mode'}
            />
          </Stack>
        </Toolbar>
      </AppBar>

      <Box sx={{ px: { xs: 2, md: 3 }, py: 2 }}>
        <Alert icon={<TipsAndUpdatesIcon />} severity='info' sx={{ mb: 2 }}>
          Local mode never calls ConfigHub auth. Connected mode is enabled only when{' '}
          <code>VITE_ENABLE_CONFIGHUB_AUTH=true</code>.
        </Alert>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant='h6'>Input</Typography>
                  <FormControl size='small' fullWidth>
                    <InputLabel id='sample-label'>Sample payload</InputLabel>
                    <Select
                      labelId='sample-label'
                      label='Sample payload'
                      value={sampleName}
                      onChange={handleSampleChange}
                    >
                      {Object.entries(sampleLabels).map(([value, label]) => (
                        <MenuItem key={value} value={value}>
                          {label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <Stack direction='row' spacing={1} useFlexGap flexWrap='wrap'>
                    <Button variant='outlined' onClick={handleLoadSample}>
                      Load sample
                    </Button>
                    <Button variant='contained' onClick={handleApplyJson} startIcon={<PlayArrowIcon />}>
                      Apply JSON
                    </Button>
                    <Button variant='text' onClick={() => setRawJson('')} startIcon={<RestartAltIcon />}>
                      Clear
                    </Button>
                  </Stack>

                  <Button variant='outlined' component='label' startIcon={<FileUploadIcon />}>
                    Upload JSON
                    <input hidden type='file' accept='application/json' onChange={handleFileUpload} />
                  </Button>

                  <Typography variant='caption' color='text.secondary'>
                    Command hint:
                  </Typography>
                  <Box component='pre' sx={{ m: 0, p: 1.5, borderRadius: 1, bgcolor: 'grey.100', fontSize: 12 }}>
                    {commandHints[sampleName]}
                  </Box>

                  <TextField
                    label='cub-scout JSON'
                    multiline
                    minRows={14}
                    maxRows={28}
                    value={rawJson}
                    onChange={(event) => setRawJson(event.target.value)}
                    sx={{ '& .MuiInputBase-root': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12 } }}
                  />

                  {parseError && <Alert severity='error'>{parseError}</Alert>}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 8 }}>
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant='h6'>{model.title}</Typography>

                  <Stack direction='row' spacing={1} useFlexGap flexWrap='wrap'>
                    {model.metrics.map((metric) => (
                      <Chip key={metric.label} variant='outlined' label={`${metric.label}: ${metric.value}`} />
                    ))}
                  </Stack>

                  <TextField
                    size='small'
                    label='Search nodes'
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder='namespace, owner, app name, kind...'
                  />

                  {filteredNodes.length === 0 ? (
                    <Alert severity='warning'>No nodes match your search.</Alert>
                  ) : (
                    <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1, maxHeight: 460, overflowY: 'auto' }}>
                      <SimpleTreeView key={`${model.kind}-${search}`} defaultExpandedItems={expandedNodeIds}>
                        {filteredNodes.map((node) => renderTreeNode(node, selectedNodeId, setSelectedNodeId))}
                      </SimpleTreeView>
                    </Box>
                  )}

                  <Divider />

                  <Box>
                    <Typography variant='subtitle2' sx={{ mb: 1 }}>Selected node details</Typography>
                    <Box component='pre' sx={{ m: 0, p: 2, borderRadius: 1, bgcolor: 'grey.100', fontSize: 12, overflow: 'auto' }}>
                      {selectedNode
                        ? JSON.stringify(selectedNode.details, null, 2)
                        : 'Select a tree node to inspect its parsed details.'}
                    </Box>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}
