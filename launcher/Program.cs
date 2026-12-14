using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Threading;
using System.Windows.Forms;

namespace AssetManagerLauncher
{
    internal static class Program
    {
        private const int Port = 18920;

        [STAThread]
        private static int Main()
        {
            string appDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            string baseUrl = "http://127.0.0.1:" + Port;
            string serverScript = Path.Combine(appDir, "src", "server.mjs");
            string logPath = Path.Combine(appDir, "server.log");

            try
            {
                if (!IsServerReady(baseUrl))
                {
                    if (!File.Exists(serverScript))
                    {
                        MessageBox.Show(
                            "未找到服务入口文件：\n" + serverScript + "\n\n请确认程序目录完整。",
                            "设备与资产管理助手",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        return 1;
                    }

                    string nodeExe = ResolveNodeExe();
                    ProcessStartInfo psi = new ProcessStartInfo
                    {
                        FileName = "cmd.exe",
                        Arguments = "/c \" \"" + nodeExe + "\" \"" + serverScript + "\" --port " + Port + " > \"" + logPath + "\" 2>&1 \"",
                        WorkingDirectory = appDir,
                        CreateNoWindow = true,
                        UseShellExecute = false,
                        WindowStyle = ProcessWindowStyle.Hidden
                    };

                    Process proc = Process.Start(psi);
                    bool ready = false;
                    for (int i = 0; i < 40; i++)
                    {
                        Thread.Sleep(300);
                        if (IsServerReady(baseUrl))
                        {
                            ready = true;
                            break;
                        }
                        if (proc != null && proc.HasExited)
                        {
                            break;
                        }
                    }

                    if (!ready)
                    {
                        MessageBox.Show(
                            "本地服务启动失败（" + baseUrl + " 未就绪）。\n\n请查看日志文件：\n" + logPath,
                            "设备与资产管理助手",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        return 1;
                    }
                }

                string edgeExe = ResolveEdgeExe();
                ProcessStartInfo edgePsi = new ProcessStartInfo
                {
                    FileName = edgeExe,
                    Arguments = "--app=" + baseUrl,
                    WorkingDirectory = appDir,
                    UseShellExecute = true
                };
                Process.Start(edgePsi);
                return 0;
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "启动设备与资产管理助手时发生异常：\n" + ex.Message,
                    "设备与资产管理助手",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return 1;
            }
        }

        private static bool IsServerReady(string baseUrl)
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(baseUrl + "/healthz");
                req.Method = "GET";
                req.Proxy = null;
                req.Timeout = 1000;
                req.ReadWriteTimeout = 1000;

                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                {
                    if (resp.StatusCode != HttpStatusCode.OK)
                    {
                        return false;
                    }
                    using (Stream stream = resp.GetResponseStream())
                    {
                        if (stream == null) return false;
                        using (StreamReader reader = new StreamReader(stream))
                        {
                            string body = reader.ReadToEnd();
                            return body.Contains("\"ok\":true") || body.Contains("\"status\":\"ready\"");
                        }
                    }
                }
            }
            catch
            {
                return false;
            }
        }

        private static string ResolveNodeExe()
        {
            string[] candidates = new[]
            {
                @"C:\Program Files\nodejs\node.exe",
                @"C:\Program Files (x86)\nodejs\node.exe",
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "nodejs", "node.exe")
            };

            foreach (string path in candidates)
            {
                if (File.Exists(path))
                {
                    return path;
                }
            }
            return "node";
        }

        private static string ResolveEdgeExe()
        {
            string[] candidates = new[]
            {
                @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Microsoft", "Edge", "Application", "msedge.exe")
            };

            foreach (string path in candidates)
            {
                if (File.Exists(path))
                {
                    return path;
                }
            }
            return "msedge.exe";
        }
    }
}
