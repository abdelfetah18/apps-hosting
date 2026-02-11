import type { Route } from "./+types/home";
import { Link } from "react-router";
import moment from "moment";
import Iconify from "~/components/Iconify";
import { getUserProjects } from "~/services/project_service";
import { useState } from "react";
import { textContainsQuery } from "~/helpers/utils";
import { Icon } from "@iconify/react";
import { Calendar, Layers, Plus, Search } from "lucide-react";

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "Home" },
    { name: "description", content: "Welcome to Apps Hosting" },
  ];
}

export async function clientLoader() {
  const getUserProjectsResult = await getUserProjects();
  if (getUserProjectsResult.isFailure()) {
    throw new Response("Failed to load project or apps", { status: 500 });
  }

  return {
    projects: getUserProjectsResult.value!,
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const [query, setQuery] = useState("");
  const projects = loaderData.projects.filter(project => textContainsQuery(project.name, query));

  return (
    <div className="w-5/6 flex flex-col gap-6 p-8">
      <div className="w-full flex flex-col gap-2">
        <h1 className="text-3xl font-semibold text-foreground">Projects</h1>
        <p className="text-muted-foreground">
          Manage and organize your projects and applications
        </p>
      </div>

      <div className="w-full flex items-center gap-4">
        <div className="flex items-center bg-input-background rounded-lg px-3 py-2 gap-2">
          <Search className="w-5 h-5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search projects..."
            className="w-96 outline-none border-none"
            value={query}
            onChange={(ev) => setQuery(ev.target.value)}
          />
        </div>
        <Link to={"/projects/create"} className="flex flex-row items-center gap-2 bg-foreground text-primary-foreground px-3 py-2 rounded-lg">
          <Plus className="w-5 h-5" />
          <div>New Project</div>
        </Link>
      </div>
      <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {
          projects.map((project, index) => {
            return (
              <Link to={`/projects/${project.id}`} key={index} className="flex flex-col border border-border cursor-pointer hover:shadow-lg hover:drop-shadow-switch-background rounded-lg px-4 py-4 gap-4">
                <div className="flex items-center gap-2">
                  <div className="text-balance text-lg hover:underline">{project.name}</div>
                  <div className="grow"></div>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-sm text-foreground">
                    <Layers className="w-4 h-4" />
                    <span>{project.apps_count}</span>
                    <span className="text-muted-foreground">{project.apps_count === 1 ? "app" : "apps"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>Created {moment(project.created_at).fromNow()}</span>
                  </div>
                </div>
              </Link>
            )
          })
        }
      </div>
    </div>
  );
}
