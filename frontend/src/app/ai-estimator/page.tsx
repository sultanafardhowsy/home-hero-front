"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { DollarSign, HardHat, Wrench, Package } from "lucide-react";

interface EstimateData {
  service?: string;
  estimated_cost_range?: {
    low_end: number;
    high_end: number;
    currency: string;
  };
  cost_breakdown?: Array<{ item: string; estimated_cost: string }>;
  required_materials?: string[];
  suggested_professionals?: string[];
}

export default function AIEstimatorPage() {
  const [description, setDescription] = useState("");
  const [estimateData, setEstimateData] = useState<EstimateData | null>(null);
  const [rawEstimate, setRawEstimate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description) return;
    
    setLoading(true);
    setEstimateData(null);
    setRawEstimate(null);

    try {
      const response = await fetch("http://localhost:5000/api/ai/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const data = await response.json();
      
      let estimateText = data.estimate;
      
      // Try to parse the JSON response from Gemini
      try {
        // Strip markdown code blocks if Gemini returns them
        if (estimateText.includes('```')) {
          const jsonMatch = estimateText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
          if (jsonMatch) {
            estimateText = jsonMatch[1];
          }
        }
        const parsed = JSON.parse(estimateText);
        setEstimateData(parsed);
      } catch (parseErr) {
        console.error("Failed to parse AI response as JSON", parseErr);
        // Fallback to raw text if not JSON
        setRawEstimate(data.estimate);
      }
      
    } catch (error) {
      console.error(error);
      setRawEstimate("Failed to get estimate. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-50 p-8 flex flex-col items-center">
      <Card className="w-full max-w-3xl">
        <CardHeader>
          <CardTitle className="text-3xl font-bold flex items-center gap-2">
            <DollarSign className="h-8 w-8 text-blue-600" />
            AI Repair Cost Estimator
          </CardTitle>
          <CardDescription className="text-lg">
            Describe the damage (e.g., "Water leaking from under the kitchen sink") and our AI will provide an estimated repair cost and action plan.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleEstimate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="description" className="font-semibold text-slate-700">Describe the issue</Label>
              <Input 
                id="description" 
                className="h-12 text-lg"
                placeholder="E.g., The living room AC is making a loud buzzing noise..." 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={loading} size="lg" className="w-full text-lg h-12">
              {loading ? "Analyzing and Estimating..." : "Get Estimate"}
            </Button>
          </form>

          {/* Fallback rendering for raw text errors */}
          {rawEstimate && !estimateData && (
            <div className="mt-8 p-6 bg-red-50 rounded-lg border border-red-100">
              <h3 className="font-semibold text-red-900 mb-2">Notice:</h3>
              <div className="text-slate-700 whitespace-pre-wrap font-mono text-sm">
                {rawEstimate}
              </div>
            </div>
          )}

          {/* Structured JSON Rendering */}
          {estimateData && (
            <div className="mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="p-6 bg-blue-50/50 rounded-xl border border-blue-100 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{estimateData.service || "Repair Service"}</h3>
                    <p className="text-sm text-slate-500">Based on your description</p>
                  </div>
                  {estimateData.estimated_cost_range && (
                    <div className="text-right">
                      <div className="text-2xl font-bold text-blue-700">
                        ${estimateData.estimated_cost_range.low_end} - ${estimateData.estimated_cost_range.high_end}
                      </div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {estimateData.estimated_cost_range.currency || "USD"}
                      </div>
                    </div>
                  )}
                </div>

                {estimateData.suggested_professionals && estimateData.suggested_professionals.length > 0 && (
                  <div className="mb-4 flex items-center flex-wrap gap-2">
                    <span className="text-sm font-medium text-slate-700 flex items-center mr-2">
                      <HardHat className="h-4 w-4 mr-1 text-slate-400" /> Who to hire:
                    </span>
                    {estimateData.suggested_professionals.map((prof, idx) => (
                      <Badge key={idx} variant="secondary" className="bg-white hover:bg-slate-100">{prof}</Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <Card className="shadow-none border-slate-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Wrench className="h-5 w-5 text-indigo-500" />
                      Cost Breakdown
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {estimateData.cost_breakdown && estimateData.cost_breakdown.length > 0 ? (
                      <ul className="space-y-3">
                        {estimateData.cost_breakdown.map((item, idx) => (
                          <li key={idx} className="flex justify-between items-start text-sm">
                            <span className="text-slate-700 pr-4">{item.item}</span>
                            <span className="font-semibold text-slate-900 whitespace-nowrap">{item.estimated_cost}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500 italic">No detailed breakdown provided.</p>
                    )}
                  </CardContent>
                </Card>

                <Card className="shadow-none border-slate-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Package className="h-5 w-5 text-emerald-500" />
                      Required Materials
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {estimateData.required_materials && estimateData.required_materials.length > 0 ? (
                      <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                        {estimateData.required_materials.map((mat, idx) => (
                          <li key={idx}>{mat}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500 italic">No specific materials listed.</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
