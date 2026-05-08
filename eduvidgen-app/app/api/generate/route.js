import { spawn } from 'child_process';
import path from 'path';

export const dynamic = 'force-dynamic';

const PYTHON_SCRIPT = path.join(
  process.cwd(),
  '..',
  'html_code-main',
  'api_wrapper.py'
);

export async function POST(request) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const send = (data) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      (async () => {
        try {
          const { topic, userId } = await request.json();

          if (!topic) {
            send({ status: 'error', message: 'Topic is required' });
            controller.close();
            return;
          }

          const userIdVal = userId || 'anonymous';

          send({ status: 'starting', message: 'Initializing pipeline...' });

          const pythonProcess = spawn('python', [PYTHON_SCRIPT, topic, userIdVal], {
            cwd: path.join(process.cwd(), '..', 'html_code-main'),
            env: {
              ...process.env,
              PYTHONUNBUFFERED: '1',
              SUPABASE_URL: process.env.SUPABASE_URL,
              SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_KEY,
            },
          });

          let stdoutData = '';
          let stderrData = '';
          let currentUrls = {};
          let output = '';

          pythonProcess.stdout.on('data', (data) => {
            output += data.toString();
            const text = data.toString();
            stdoutData += text;
            
            const lines = text.split('\n').filter((line) => line.trim());
            for (const line of lines) {
              if (line.startsWith('Status: ')) {
                const status = line.replace('Status: ', '').trim();
                
                // Skip completed here - let on('close') handle it with full data
                if (status === 'completed') continue;
                
                send({ status, message: getStatusMessage(status), ...currentUrls });
              }
              if (line.startsWith('Video URL: ')) {
                const videoUrl = line.replace('Video URL: ', '').trim();
                currentUrls = { ...currentUrls, videoUrl };
              }
              if (line.startsWith('Script: ')) {
                const script = line.replace('Script: ', '').trim();
                try {
                  currentUrls.script = JSON.parse(script);
                } catch (e) {
                  currentUrls.script = script;
                }
              }
              if (line.startsWith('Scenes: ')) {
                const scenes = line.replace('Scenes: ', '').trim();
                try {
                  currentUrls.scenes = JSON.parse(scenes);
                } catch (e) {
                  currentUrls.scenes = scenes;
                }
              }
            }
          });

          pythonProcess.stderr.on('data', (data) => {
            stderrData += data.toString();
          });

          pythonProcess.on('close', (code) => {
            // Extract final URL from the last line of output
            const lines = output.trim().split('\n');
            const lastLine = lines[lines.length - 1];
            
            console.log("FINAL OUTPUT:", output);
            console.log("EXTRACTED URL:", lastLine);
            
            if (lastLine.startsWith('http')) {
              currentUrls = { ...currentUrls, videoUrl: lastLine };
            }
            
            if (code === 0) {
              send({ status: 'completed', message: 'Video generated successfully!', ...currentUrls });
            } else {
              send({ status: 'error', message: stderrData || 'Pipeline failed' });
            }
            controller.close();
          });

          pythonProcess.on('error', (err) => {
            send({ status: 'error', message: err.message });
            controller.close();
          });

        } catch (error) {
          send({ status: 'error', message: error.message });
          controller.close();
        }
      })();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}

function getStatusMessage(status) {
  const messages = {
    initializing: 'Initializing...',
    loading_llm: 'Loading AI model...',
    generating_script: 'Generating educational script...',
    generating_html: 'Creating slides...',
    html_generated: 'Slides created!',
    capturing_snapshots: 'Capturing snapshots...',
    snapshots_captured: 'Snapshots captured!',
    generating_audio: 'Generating narration audio...',
    audio_generated: 'Audio generated!',
    compiling_video: 'Compiling final video...',
    video_compiled: 'Video compiled!',
    completed: 'Done!',
  };
  return messages[status] || status;
}
