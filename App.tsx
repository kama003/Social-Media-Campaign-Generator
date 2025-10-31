import React, { useState, useRef, useEffect } from 'react';
import { Campaign, ChatMessage, MessageAuthor, ChatState } from './types';
import { generateCampaignContent, generateCampaignImage, initializeChat, sendMessageToBot } from './services/geminiService';
import Spinner from './components/Spinner';
import { CampaignIcon, ChatIcon, SendIcon, BotIcon, UserIcon, DownloadIcon } from './components/icons';

type View = 'campaign' | 'chat';

const App: React.FC = () => {
    const [view, setView] = useState<View>('campaign');
    const [prompt, setPrompt] = useState('');
    const [campaign, setCampaign] = useState<Campaign | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [imageStyle, setImageStyle] = useState('Photorealistic');
    const [imageAspectRatio, setImageAspectRatio] = useState('1:1');

    const [chatState, setChatState] = useState<ChatState>({ instance: null, messages: [] });
    const [chatInput, setChatInput] = useState('');
    const [isChatLoading, setIsChatLoading] = useState(false);

    const chatMessagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (view === 'chat' && !chatState.instance) {
            setChatState({
                instance: initializeChat(),
                messages: [{ author: MessageAuthor.BOT, text: "Hello! How can I help you with your marketing today?" }]
            });
        }
    }, [view, chatState.instance]);

    useEffect(() => {
        chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatState.messages]);

    const handleGenerateCampaign = async () => {
        if (!prompt.trim()) {
            setError("Please enter a campaign description.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setCampaign(null);
        try {
            const [content, image] = await Promise.all([
                generateCampaignContent(prompt),
                generateCampaignImage(prompt, imageStyle, imageAspectRatio)
            ]);
            setCampaign({ ...content, image });
        } catch (err) {
            setError(err instanceof Error ? err.message : "An unknown error occurred.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDownloadImage = () => {
        if (!campaign?.image) return;
        const link = document.createElement('a');
        link.href = campaign.image;
        link.download = `campaign-visual-${prompt.slice(0, 20).replace(/\s/g, '_')}.jpeg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    
    const handleSendMessage = async () => {
        if (!chatInput.trim() || !chatState.instance) return;

        const userMessage: ChatMessage = { author: MessageAuthor.USER, text: chatInput };
        setChatState(prevState => ({ ...prevState, messages: [...prevState.messages, userMessage] }));
        setChatInput('');
        setIsChatLoading(true);

        try {
            const botResponseText = await sendMessageToBot(chatState.instance, chatInput);
            const botMessage: ChatMessage = { author: MessageAuthor.BOT, text: botResponseText };
            setChatState(prevState => ({ ...prevState, messages: [...prevState.messages, botMessage] }));
        } catch (err) {
            const errorMessage: ChatMessage = { author: MessageAuthor.BOT, text: "Sorry, I'm having trouble connecting. Please try again." };
            setChatState(prevState => ({ ...prevState, messages: [...prevState.messages, errorMessage] }));
        } finally {
            setIsChatLoading(false);
        }
    };
    
    return (
        <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col md:flex-row font-sans">
            {/* Control Panel */}
            <aside className="w-full md:w-1/3 lg:w-1/4 bg-gray-950 p-6 flex flex-col space-y-6 border-r border-gray-800">
                <header className="flex items-center space-x-3">
                     <svg className="w-8 h-8 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 01-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 013.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 013.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 01-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.572L16.5 21.75l-.398-1.178a3.375 3.375 0 00-2.455-2.456L12.75 18l1.178-.398a3.375 3.375 0 002.455-2.456L16.5 14.25l.398 1.178a3.375 3.375 0 002.456 2.456L20.25 18l-1.178.398a3.375 3.375 0 00-2.456 2.456z" />
                    </svg>
                    <h1 className="text-2xl font-bold text-white">Campaign AI</h1>
                </header>

                {/* View Toggles */}
                <div className="flex bg-gray-800 rounded-lg p-1">
                    <button onClick={() => setView('campaign')} className={`w-1/2 py-2 px-4 rounded-md text-sm font-medium flex items-center justify-center space-x-2 transition-colors ${view === 'campaign' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>
                        <CampaignIcon className="w-5 h-5" />
                        <span>Generator</span>
                    </button>
                    <button onClick={() => setView('chat')} className={`w-1/2 py-2 px-4 rounded-md text-sm font-medium flex items-center justify-center space-x-2 transition-colors ${view === 'chat' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>
                        <ChatIcon className="w-5 h-5" />
                        <span>Chat Assistant</span>
                    </button>
                </div>

                {view === 'campaign' ? (
                    <div className="flex-grow flex flex-col space-y-4">
                        <div>
                            <label htmlFor="prompt" className="text-sm font-medium text-gray-400">Campaign Description</label>
                            <textarea
                                id="prompt"
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="e.g., A new line of sustainable, reusable coffee cups made from bamboo."
                                className="w-full h-40 mt-1 p-3 bg-gray-800 border border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow text-gray-200"
                            />
                        </div>
                        <div className="space-y-4">
                            <h3 className="text-sm font-medium text-gray-400">Image Options</h3>
                            <div className="space-y-1">
                                <label htmlFor="imageStyle" className="text-xs font-medium text-gray-500">Style</label>
                                <select
                                    id="imageStyle"
                                    value={imageStyle}
                                    onChange={(e) => setImageStyle(e.target.value)}
                                    className="w-full p-2 bg-gray-800 border border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow text-gray-200 text-sm"
                                >
                                    <option>Photorealistic</option>
                                    <option>Minimalist</option>
                                    <option>Vibrant</option>
                                    <option>Professional</option>
                                    <option>Abstract</option>
                                    <option>Vintage</option>
                                </select>
                            </div>
                             <div className="space-y-1">
                                <label htmlFor="aspectRatio" className="text-xs font-medium text-gray-500">Aspect Ratio</label>
                                <select
                                    id="aspectRatio"
                                    value={imageAspectRatio}
                                    onChange={(e) => setImageAspectRatio(e.target.value)}
                                    className="w-full p-2 bg-gray-800 border border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow text-gray-200 text-sm"
                                >
                                    <option value="1:1">1:1 (Square)</option>
                                    <option value="16:9">16:9 (Landscape)</option>
                                    <option value="9:16">9:16 (Portrait)</option>
                                    <option value="4:3">4:3 (Standard)</option>
                                    <option value="3:4">3:4 (Vertical)</option>
                                </select>
                            </div>
                        </div>

                         <button
                            onClick={handleGenerateCampaign}
                            disabled={isLoading}
                            className="w-full flex justify-center items-center py-3 px-4 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 disabled:bg-indigo-800 disabled:cursor-not-allowed transition-colors duration-300 mt-auto"
                        >
                            {isLoading ? <><Spinner /> <span className="ml-2">Generating...</span></> : 'Generate Campaign'}
                        </button>
                        {error && <p className="text-red-400 text-sm">{error}</p>}
                    </div>
                ) : (
                    <div className="flex-grow flex flex-col h-full">
                         <div className="flex-grow bg-gray-800 rounded-lg p-4 overflow-y-auto space-y-4 mb-4">
                            {chatState.messages.map((msg, index) => (
                                <div key={index} className={`flex items-start gap-3 ${msg.author === MessageAuthor.USER ? 'justify-end' : 'justify-start'}`}>
                                    {msg.author === MessageAuthor.BOT && <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center"><BotIcon className="w-5 h-5 text-white"/></div>}
                                    <div className={`max-w-xs md:max-w-md lg:max-w-xs xl:max-w-sm px-4 py-2 rounded-lg ${msg.author === MessageAuthor.USER ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-gray-700 text-gray-200 rounded-bl-none'}`}>
                                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                                    </div>
                                    {msg.author === MessageAuthor.USER && <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center"><UserIcon className="w-5 h-5 text-white"/></div>}
                                </div>
                            ))}
                            {isChatLoading && (
                                <div className="flex items-start gap-3 justify-start">
                                     <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center"><BotIcon className="w-5 h-5 text-white"/></div>
                                     <div className="bg-gray-700 rounded-lg px-4 py-3 flex items-center space-x-2">
                                        <Spinner className="w-4 h-4" />
                                        <span className="text-sm text-gray-400">Thinking...</span>
                                     </div>
                                </div>
                            )}
                            <div ref={chatMessagesEndRef} />
                        </div>
                        <div className="flex-shrink-0 flex items-center space-x-2">
                            <input
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && !isChatLoading && handleSendMessage()}
                                placeholder="Ask a question..."
                                className="w-full p-3 bg-gray-800 border border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow text-gray-200"
                            />
                            <button onClick={handleSendMessage} disabled={isChatLoading} className="p-3 bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:bg-indigo-800 disabled:cursor-not-allowed">
                                <SendIcon className="text-white"/>
                            </button>
                        </div>
                    </div>
                )}
            </aside>

            {/* Main Content */}
            <main className="w-full md:w-2/3 lg:w-3/4 p-8 overflow-y-auto">
                {!campaign && !isLoading && (
                    <div className="flex items-center justify-center h-full">
                        <div className="text-center text-gray-500">
                           <CampaignIcon className="mx-auto h-16 w-16" />
                            <h2 className="mt-4 text-2xl font-semibold">Your Campaign Awaits</h2>
                            <p className="mt-1">Enter a description to generate your social media assets.</p>
                        </div>
                    </div>
                )}

                {isLoading && (
                     <div className="flex items-center justify-center h-full">
                        <div className="text-center text-gray-400">
                            <Spinner className="w-12 h-12 mx-auto" />
                            <p className="mt-4 text-lg">Crafting your perfect campaign...</p>
                        </div>
                    </div>
                )}

                {campaign && (
                    <div className="animate-fade-in">
                        <h2 className="text-3xl font-bold text-white mb-6">Generated Campaign</h2>
                        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                            <div className="lg:col-span-2 space-y-4">
                                <h3 className="text-xl font-semibold text-indigo-400">Generated Visual</h3>
                                <img src={campaign.image} alt="Generated campaign visual" className="rounded-lg shadow-2xl w-full object-cover" style={{ aspectRatio: imageAspectRatio.replace(':', ' / ') }} />
                                <button
                                    onClick={handleDownloadImage}
                                    className="w-full flex justify-center items-center py-2 px-4 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-600 transition-colors duration-300 space-x-2"
                                >
                                    <DownloadIcon className="w-5 h-5" />
                                    <span>Download Image</span>
                                </button>
                            </div>
                            <div className="lg:col-span-3 space-y-6">
                                <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
                                    <h4 className="text-lg font-bold text-white mb-2">Facebook Post</h4>
                                    <p className="text-indigo-400 font-semibold mb-3">{campaign.facebook.headline}</p>
                                    <p className="text-gray-300 whitespace-pre-wrap">{campaign.facebook.body}</p>
                                </div>
                                <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
                                    <h4 className="text-lg font-bold text-white mb-2">Instagram Post</h4>
                                    <p className="text-indigo-400 font-semibold mb-3">{campaign.instagram.headline}</p>
                                    <p className="text-gray-300 whitespace-pre-wrap">{campaign.instagram.body}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default App;