import { NextResponse } from "next/server";
import { execFile } from "child_process";
import path from "path";

export async function POST(request: Request) {
  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const projectRoot = path.resolve(/*turbopackIgnore: true*/ process.cwd());
  const script = path.join(projectRoot, "predict.py");
  const venvPython = path.join(projectRoot, "venv", "bin", "python3");

  return new Promise<NextResponse>((resolve) => {
    const child = execFile(
      venvPython,
      [script],
      { cwd: projectRoot, timeout: 15000 },
      (err, stdout, stderr) => {
        if (err) {
          console.error("predict.py error:", stderr || err.message);
          resolve(
            NextResponse.json(
              { error: "Prediction service unavailable. Make sure Python and scikit-learn are installed." },
              { status: 503 }
            )
          );
          return;
        }

        try {
          const result = JSON.parse(stdout);
          if (result.error) {
            resolve(
              NextResponse.json({ error: result.error }, { status: 400 })
            );
          } else {
            resolve(NextResponse.json(result));
          }
        } catch {
          console.error("predict.py bad output:", stdout);
          resolve(
            NextResponse.json(
              { error: "Prediction returned invalid data." },
              { status: 500 }
            )
          );
        }
      }
    );

    child.stdin?.write(JSON.stringify(payload));
    child.stdin?.end();
  });
}
