'use client';
// Chakra UI demonstration (isolated module): a "quick task" card built only with
// Chakra components. It uses its own ChakraProvider so it does not affect the rest of the app.
import { useState } from 'react';
import Link from 'next/link';
import { ChakraProvider, defaultSystem, Alert, Badge, Box, Button, Card, Container, Field, Heading, HStack, Input, Progress, Stack, Text } from '@chakra-ui/react';

const sample = [
  { title: 'Define site map', status: 'done' },
  { title: 'Build home page', status: 'in progress' },
  { title: 'Accessibility review', status: 'to do' },
];
const palette = { done: 'green', 'in progress': 'blue', 'to do': 'gray' };

export default function ChakraDemo() {
  const [tasks, setTasks] = useState(sample);
  const [title, setTitle] = useState('');
  const [touched, setTouched] = useState(false);
  const invalid = touched && title.trim().length < 3;
  const done = tasks.filter((t) => t.status === 'done').length;

  function add(e) {
    e.preventDefault();
    setTouched(true);
    if (title.trim().length < 3) return;
    setTasks([...tasks, { title: title.trim(), status: 'to do' }]);
    setTitle('');
    setTouched(false);
  }

  return (
    <ChakraProvider value={defaultSystem}>
      <Container maxW="lg" py="8">
        <Text mb="4" fontSize="sm"><Link href="/about">← Back to TaskFlow</Link></Text>
        <Heading as="h1" size="xl" mb="2">Chakra UI demo</Heading>
        <Text mb="6" color="fg.muted">Card, Field, Input, Badge, Progress and Alert components (static sample data).</Text>
        <Card.Root>
          <Card.Header>
            <Heading as="h2" size="md">Quick task list</Heading>
          </Card.Header>
          <Card.Body>
            <Stack gap="3">
              {tasks.map((t) => (
                <HStack key={t.title} justify="space-between">
                  <Text>{t.title}</Text>
                  <Badge colorPalette={palette[t.status]}>{t.status}</Badge>
                </HStack>
              ))}
              <Box>
                <Progress.Root value={Math.round((done / tasks.length) * 100)} aria-label="Completed tasks">
                  <Progress.Label>{done} of {tasks.length} done</Progress.Label>
                  <Progress.Track mt="1"><Progress.Range /></Progress.Track>
                </Progress.Root>
              </Box>
              <form onSubmit={add} noValidate>
                <Field.Root invalid={invalid}>
                  <Field.Label>New task</Field.Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" />
                  <Field.ErrorText>At least 3 characters</Field.ErrorText>
                </Field.Root>
                <Button type="submit" mt="3" colorPalette="blue">Add task</Button>
              </form>
            </Stack>
          </Card.Body>
        </Card.Root>
        <Alert.Root status="info" mt="6">
          <Alert.Indicator />
          <Alert.Title>Chakra styles are scoped to this page; the main app uses Tailwind CSS.</Alert.Title>
        </Alert.Root>
      </Container>
    </ChakraProvider>
  );
}
