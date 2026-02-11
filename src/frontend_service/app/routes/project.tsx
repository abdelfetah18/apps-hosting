import moment from "moment";
import type { Route } from "./+types/project";
import { Link, useOutletContext } from "react-router";
import Iconify from "~/components/Iconify";
import { RUNTIMES_LOGOS } from "~/consts";
import { getProjectById } from "~/services/project_service";
import { listApps } from "~/services/app_service";
import { useState } from "react";
import { textContainsQuery } from "~/helpers/utils";
import { Plus, Search } from "lucide-react";

export async function clientLoader({ params }: Route.LoaderArgs) {
    const projectId = params.project_id;

    const [projectResult, appsResult] = await Promise.all([
        getProjectById(projectId),
        listApps(projectId),
    ]);

    if (projectResult.isFailure() || appsResult.isFailure()) {
        throw new Response("Failed to load project or apps", { status: 500 });
    }

    return {
        project: projectResult.value!,
        apps: appsResult.value!,
    };
}

export default function Project({ params, loaderData }: Route.ComponentProps) {
    const [query, setQuery] = useState("");

    const project = loaderData.project;
    const apps = loaderData.apps.filter(app => textContainsQuery(app.name, query));

    return (
        <div className="w-full flex flex-col gap-8 px-16 py-8 overflow-auto">
            <h1 className="text-3xl font-semibold text-foreground mb-2">{project.name}</h1>
            <div className="w-full flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-semibold text-foreground">Apps</h2>
                        <p className="text-sm text-muted-foreground mt-1">
                            {apps.length} {apps.length === 1 ? "app" : "apps"} in
                            this project
                        </p>
                    </div>
                    <Link to={`/projects/${params.project_id}/apps/create`} className="flex flex-row items-center gap-2 bg-foreground text-primary-foreground px-3 py-2 rounded-lg">
                        <Plus className="w-5 h-5" />
                        <div>New App</div>
                    </Link>
                </div>

                <div className="w-full flex flex-col gap-2">
                    {
                        apps.map((app, index) => {
                            return (
                                <Link to={`/projects/${params.project_id}/apps/${app.id}`} key={index} className="w-full flex flex-col border border-border hover:shadow-lg cursor-pointer rounded-lg px-8 py-4 gap-1">
                                    <div className="flex items-center gap-2">
                                        <div className="text-balance font-semibold hover:underline">{app.name}</div>
                                        <div className="flex items-center gap-1">
                                            <Iconify icon={RUNTIMES_LOGOS[app.runtime]} size={16} />
                                            <div className="text-black text-xs">{app.runtime}</div>
                                        </div>
                                        <div className="grow"></div>
                                        <div className="text-gray-600 text-xs">{moment(app.created_at).format("dddd DD, MMMM YYYY HH:MM:ss")}</div>
                                    </div>
                                </Link>
                            )
                        })
                    }
                </div>
            </div>
        </div>
    );
}
